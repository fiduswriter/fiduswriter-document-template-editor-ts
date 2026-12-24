import {baseKeymap} from "prosemirror-commands"
import {buildInputRules, buildKeymap} from "prosemirror-example-setup"
import {gapCursor} from "prosemirror-gapcursor"
import {history} from "prosemirror-history"
import {keymap} from "prosemirror-keymap"
import {menuBar, type MenuElement} from "prosemirror-menu"
import type {Node, Schema} from "prosemirror-model"
import {EditorState, Plugin} from "prosemirror-state"
import {tableEditing} from "prosemirror-tables"
import {EditorView} from "prosemirror-view"
import sortable from "sortablejs"

import {docSchema} from "@fiduswriter/document/schema/document/index"
import {toFullJSON, toMiniJSON} from "@fiduswriter/document/schema/mini_json"
import {
    ContributorsPartView,
    TagsPartView
} from "@fiduswriter/document/state_plugins"
import {DialogTabs, ensureCSS, findTarget, gettext, staticUrl} from "fwtoolkit"

import {DocumentStyleDialog} from "./document_style_dialog.js"
import {ExportTemplateDialog} from "./export_template_dialog.js"
import {
    contributorsPartSchema,
    headingMenuContent,
    headingPartSchema,
    helpMenuContent,
    helpSchema,
    richtextMenuContent,
    richtextPartSchema,
    tableMenuContent,
    tablePartSchema,
    tagsPartSchema
} from "./schema.js"
import {
    bibliographyHeaderTemplate,
    citationstyleTemplate,
    documentDesignerTabs,
    documentDesignerTemplate,
    documentStylesTemplate,
    exportTemplatesTemplate,
    idTypesTemplate,
    languageTemplate
} from "./templates.js"
import {addHeadingIds, debounced, noTrack} from "./tools.js"
import type {
    CitationStyleMap,
    DocumentStyle,
    DocumentTemplateApi,
    DocumentTemplateValue,
    ExportTemplate,
    TemplateCurrentValue
} from "./types.js"
import type {FidusNode} from "@fiduswriter/document"

/** Options accepted by the {@link DocumentTemplateDesigner} constructor. */
export interface DesignerOptions {
    /**
     * Whether to show the "Document styles" / "Export templates" management
     * buttons (which open dialogs backed by {@link DocumentTemplateApi}).
     * Hosts that manage styles and export templates through their own UI (for
     * example a CMS plugin admin) can set this to `false` and use the designer
     * purely for the drag & drop document structure. Defaults to `true`.
     */
    manageStylesAndTemplates?: boolean
    /**
     * Whether to render the designer as three tabs ("Basic information",
     * "Document structure", "Settings/value") instead of one long form.
     * Defaults to `true`: hosts render the designer as a regular page with
     * tabs, both in the SPA and in the Django admin.
     */
    tabs?: boolean
    /**
     * Called whenever the user changes the template (design 5, boards
     * 61/62: the host disables "Save" until then).
     */
    onChange?: () => void
}

export class DocumentTemplateDesigner {
    id: number
    title: string
    value: DocumentTemplateValue
    documentStyles: DocumentStyle[]
    citationStyles: CitationStyleMap
    exportTemplates: ExportTemplate[]
    dom: HTMLElement
    documentTemplateApi: DocumentTemplateApi
    manageStylesAndTemplates: boolean
    tabs: boolean
    onChange?: () => void

    editors: Array<[HTMLElement, EditorView]>
    listeners: {onScroll: () => void; onDocumentClick: (event: Event) => void}
    /** The card after which the next added part is inserted (board 62). */
    insertAfterAnchor: HTMLElement | null = null

    constructor(
        id: number,
        title: string,
        value: Node,
        documentStyles: DocumentStyle[],
        citationStyles: CitationStyleMap,
        exportTemplates: ExportTemplate[],
        dom: HTMLElement,
        documentTemplateApi: DocumentTemplateApi,
        options: DesignerOptions = {}
    ) {
        ensureCSS(staticUrl("css/fwtoolkit/input_list.css"))
        this.id = id
        this.title = title
        this.value = toFullJSON(
            value as unknown as Record<string, unknown>,
            docSchema
        ) as unknown as DocumentTemplateValue
        this.documentStyles = documentStyles
        this.citationStyles = citationStyles
        this.exportTemplates = exportTemplates
        this.dom = dom
        this.documentTemplateApi = documentTemplateApi
        this.manageStylesAndTemplates = options.manageStylesAndTemplates ?? true
        this.tabs = options.tabs ?? true
        this.onChange = options.onChange

        this.editors = []
        this.listeners = {
            onScroll: debounced(200, () => this.onScroll()),
            onDocumentClick: (event: Event) => {
                const target = event.target as Element | null
                if (
                    target?.closest(
                        ".part-menu-button, .add-part-button, .part-menu, .add-part-pulldown"
                    )
                ) {
                    return
                }
                this.closeMenus()
            }
        }
    }

    init() {
        if (this.tabs) {
            const {tabs, html} = documentDesignerTabs({
                id: this.id,
                title: this.title,
                value: this.value,
                documentStyles: this.documentStyles,
                exportTemplates: this.exportTemplates,
                citationStyles: this.citationStyles,
                manageStylesAndTemplates: this.manageStylesAndTemplates
            })
            this.dom.innerHTML = html
            // Switching tabs is what hides the inactive panels; without
            // bind() every section stays visible, stacked below the first.
            new DialogTabs(tabs, {containerId: "fw-designer-tabs"}).bind(
                this.dom
            )
        } else {
            this.dom.innerHTML = documentDesignerTemplate({
                id: this.id,
                title: this.title,
                value: this.value,
                documentStyles: this.documentStyles,
                exportTemplates: this.exportTemplates,
                citationStyles: this.citationStyles,
                manageStylesAndTemplates: this.manageStylesAndTemplates
            })
        }
        ensureCSS([
            staticUrl("css/fwtoolkit/common.css"),
            staticUrl("css/fwtoolkit/dialog.css"),
            staticUrl("css/fwtoolkit/pulldown.css"),
            staticUrl("css/prosemirror.css"),
            staticUrl("css/prosemirror-menu.css"),
            staticUrl("css/prosemirror-example-setup.css"),
            staticUrl("css/document_template_designer.css"),
            staticUrl("css/editor/tags.css"),
            staticUrl("css/editor/contributors.css"),
            staticUrl("css/fwtoolkit/dialog.css"),
            staticUrl("css/editor/table.css"),
            staticUrl("css/fwtoolkit/dialog_table.css")
        ])
        this.setupInitialEditors()
        this.decoratePartBlocks()
        this.bind()
    }

    /**
     * Turn each structure card into a design-5 card: a drag handle, the part
     * name, the ellipsis menu and the green side actions used by boards
     * 62/63 (insert-after "+" and delete trash). The original inline
     * "Configure" link is hidden via CSS.
     */
    decoratePartBlocks() {
        this.dom
            .querySelectorAll(".to-container .doc-part-block")
            .forEach(block => {
                const header = block.querySelector(
                    ".doc-part-header"
                ) as HTMLElement | null
                if (!header) {
                    return
                }
                const fixed = block.classList.contains("fixed")
                if (!fixed) {
                    this.addDragHandle(header)
                    if (!header.querySelector(".part-card-actions")) {
                        const actions = document.createElement("div")
                        actions.className = "part-card-actions"
                        // Only parts with a settings panel (`.attrs`) can be
                        // configured. The separator has none.
                        const configurable = Boolean(
                            block.querySelector(".attrs")
                        )
                        actions.innerHTML = `<button type="button" class="part-menu-button" aria-haspopup="true" aria-expanded="false" aria-label="${gettext("Options")}"><i class="fa-solid fa-ellipsis-vertical"></i></button>
                                <div class="fw-pulldown part-menu"><ul>
                                    ${
                                        configurable
                                            ? `<li><span class="fw-pulldown-item configure"><i class="fa-solid fa-sliders"></i> ${gettext("Configure")}</span></li>`
                                            : ""
                                    }
                                    <li><span class="fw-pulldown-item delete-part"><i class="fa-solid fa-trash"></i> ${gettext("Delete")}</span></li>
                                </ul></div>`
                        header.appendChild(actions)
                    }
                }
                // Design 5 (boards 62/63): the green "+" and trash actions
                // sit to the right of each card, outside the grey card. The
                // obligatory fixed title card only gets the insert-after "+".
                if (!block.querySelector(".doc-part-side-actions")) {
                    const sideActions = document.createElement("div")
                    sideActions.className = "doc-part-side-actions"
                    sideActions.innerHTML = `<button type="button" class="insert-part-after" aria-haspopup="true" aria-expanded="false" aria-label="${gettext("Insert part after this one")}" title="${gettext("Insert part after this one")}"><i class="fa-solid fa-circle-plus"></i></button>${
                        fixed
                            ? ""
                            : `
                        <button type="button" class="delete-part-button delete-part" aria-label="${gettext("Delete")}" title="${gettext("Delete")}"><i class="fa-solid fa-trash"></i></button>`
                    }`
                    block.appendChild(sideActions)
                }
            })
    }

    /** Add the drag grip to a card header, unless it already has one. */
    addDragHandle(header: HTMLElement) {
        if (header.querySelector(".drag-handle")) {
            return
        }
        const handle = document.createElement("span")
        handle.className = "drag-handle"
        handle.innerHTML = '<i class="fa-solid fa-grip-vertical"></i>'
        header.prepend(handle)
    }

    getCurrentValue(): TemplateCurrentValue {
        let valid = true
        const ids: string[] = []
        const errors: Record<string, string> = {}
        const titleEl = this.dom.querySelector(
            "input.title"
        ) as HTMLInputElement
        if (titleEl.classList.contains("error-element")) {
            titleEl.classList.remove("error-element")
        }
        this.title = titleEl.value
        if (!this.title.length) {
            valid = false
            errors.empty_template_title = gettext("The template needs a title.")
            titleEl.classList.add("error-element")
            titleEl.scrollIntoView({block: "center", behavior: "smooth"})
        }
        const importIdEl = this.dom.querySelector(
            "input.import-id"
        ) as HTMLInputElement
        const importId = importIdEl.value
        if (!importId.length) {
            valid = false
            errors.empty_import_id = gettext("The template needs an ID.")
            importIdEl.classList.add("error-element")
            importIdEl.scrollIntoView({block: "center", behavior: "smooth"})
        }
        if (/\s/.test(importId)) {
            valid = false
            errors.no_spaces = gettext("The template ID cannot contain spaces.")
            importIdEl.classList.add("error-element")
            importIdEl.scrollIntoView({block: "center", behavior: "smooth"})
        }
        // Clear any previous regex error styling
        this.dom.querySelectorAll(".id-type-regex").forEach(el => {
            if (el.classList.contains("error-element")) {
                el.classList.remove("error-element")
            }
        })

        this.value = {
            type: "doc",
            content: [{type: "title"}].concat(
                Array.from(
                    this.dom.querySelectorAll(
                        ".to-container .doc-part-block:not(.fixed)"
                    )
                ).map(el => {
                    const type = (el as HTMLElement).dataset.type as string,
                        id = (el.querySelector("input.id") as HTMLInputElement)
                            .value,
                        title = (el.querySelector(
                            "input.title"
                        ) as HTMLInputElement)
                            ? (
                                  el.querySelector(
                                      "input.title"
                                  ) as HTMLInputElement
                              ).value
                            : false,
                        help = this.getEditorValue(
                            el.querySelector(".instructions") as HTMLElement
                        ),
                        initial = this.getEditorValue(
                            el.querySelector(".initial") as HTMLElement,
                            true
                        ),
                        locking = (el.querySelector(
                            ".locking option:checked"
                        ) as HTMLOptionElement)
                            ? (
                                  el.querySelector(
                                      ".locking option:checked"
                                  ) as HTMLOptionElement
                              ).value
                            : "false",
                        optional = (el.querySelector(
                            ".optional option:checked"
                        ) as HTMLOptionElement)
                            ? (
                                  el.querySelector(
                                      ".optional option:checked"
                                  ) as HTMLOptionElement
                              ).value
                            : false,
                        attrs: FidusNode["attrs"] = {id, title},
                        node: FidusNode = {type, attrs}
                    if (help) {
                        attrs.help = help
                    }
                    if (initial) {
                        attrs.initial = initial
                        node.content = JSON.parse(JSON.stringify(initial))
                    }
                    if (optional !== "false") {
                        attrs.optional = optional
                    }
                    if (optional === "hidden") {
                        attrs.hidden = true
                    }
                    if (locking !== "false") {
                        attrs.locking = locking
                    }
                    switch (type) {
                        case "richtext_part":
                        case "heading_part": {
                            attrs.elements = Array.from(
                                el.querySelectorAll(".elements:checked")
                            ).map(el => (el as HTMLInputElement).value)
                            if (!(attrs.elements as string[]).length) {
                                attrs.elements = ["paragraph"]
                            }
                            attrs.marks = Array.from(
                                el.querySelectorAll(".marks:checked")
                            ).map(el => (el as HTMLInputElement).value)
                            const language = (
                                el.querySelector(
                                    ".language"
                                ) as HTMLSelectElement
                            ).value
                            if (language !== "false") {
                                attrs.language = language
                            }
                            if (!node.content) {
                                node.content = [
                                    {type: (attrs.elements as string[])[0]}
                                ]
                            }
                            const metadata = (
                                el.querySelector(
                                    "select.metadata"
                                ) as HTMLSelectElement
                            ).value
                            if (metadata !== "false") {
                                attrs.metadata = metadata
                            }
                            break
                        }
                        case "table_part": {
                            attrs.elements = Array.from(
                                el.querySelectorAll(".elements:checked")
                            ).map(el => (el as HTMLInputElement).value)
                            if (
                                !(attrs.elements as string[]).includes(
                                    "paragraph"
                                )
                            ) {
                                // tables need to allow paragraphs
                                ;(attrs.elements as string[]).push("paragraph")
                            }
                            attrs.marks = Array.from(
                                el.querySelectorAll(".marks:checked")
                            ).map(el => (el as HTMLInputElement).value)
                            const language = (
                                el.querySelector(
                                    ".language"
                                ) as HTMLSelectElement
                            ).value
                            if (language !== "false") {
                                attrs.language = language
                            }
                            if (!node.content) {
                                node.content = [
                                    {
                                        type: "table",
                                        content: [
                                            {type: "table_caption"},
                                            {
                                                type: "table_body",
                                                content: [
                                                    {
                                                        type: "table_row",
                                                        content: [
                                                            {
                                                                type: "table_cell",
                                                                content: [
                                                                    {
                                                                        type: "paragraph"
                                                                    }
                                                                ]
                                                            }
                                                        ]
                                                    }
                                                ]
                                            }
                                        ]
                                    }
                                ]
                            }
                            break
                        }
                        case "contributors_part":
                        case "tags_part": {
                            attrs.item_title = (
                                el.querySelector(
                                    "input.item_title"
                                ) as HTMLInputElement
                            ).value
                            const metadata = (
                                el.querySelector(
                                    "select.metadata"
                                ) as HTMLSelectElement
                            ).value
                            if (metadata !== "false") {
                                attrs.metadata = metadata
                            }
                            break
                        }
                        default:
                            break
                    }
                    if (el.classList.contains("error-element")) {
                        el.classList.remove("error-element")
                    }
                    if (!id.length) {
                        valid = false
                        errors.missing_id = gettext(
                            "All document parts need an ID."
                        )
                        el.classList.add("error-element")
                        ;(el as HTMLElement).scrollIntoView({
                            block: "center",
                            behavior: "smooth"
                        })
                    }
                    if (/\s/.test(id)) {
                        valid = false
                        errors.no_spaces = gettext("IDs cannot contain spaces.")
                        el.classList.add("error-element")
                        ;(el as HTMLElement).scrollIntoView({
                            block: "center",
                            behavior: "smooth"
                        })
                    }
                    if (ids.includes(id)) {
                        valid = false
                        Array.from(
                            this.dom.querySelectorAll(
                                ".to-container .doc-part-block:not(.fixed)"
                            )
                        ).map(el => {
                            const id_duplicate = (
                                el.querySelector("input.id") as HTMLInputElement
                            ).value
                            if (id_duplicate == id) {
                                el.classList.add("error-element")
                            }
                        })
                        ;(el as HTMLElement).scrollIntoView({
                            block: "center",
                            behavior: "smooth"
                        })
                        errors.unique_id = gettext("IDs have to be unique.")
                    }
                    ids.push(id)
                    return node
                })
            ),
            attrs: {
                import_id: importId,
                footnote_elements: Array.from(
                    this.dom.querySelectorAll(
                        ".footnote-value .elements:checked"
                    )
                ).map(el => (el as HTMLInputElement).value),
                footnote_marks: Array.from(
                    this.dom.querySelectorAll(".footnote-value .marks:checked")
                ).map(el => (el as HTMLInputElement).value),
                language: this.dom.querySelector(
                    ".language-value option:checked"
                )
                    ? (
                          this.dom.querySelector(
                              ".language-value option:checked"
                          ) as HTMLOptionElement
                      ).value
                    : false,
                languages: Array.from(
                    this.dom.querySelectorAll(".languages-value option:checked")
                ).map(el => (el as HTMLOptionElement).value),
                citationstyle: this.dom.querySelector(
                    ".citationstyle-value option:checked"
                )
                    ? (
                          this.dom.querySelector(
                              ".citationstyle-value option:checked"
                          ) as HTMLOptionElement
                      ).value
                    : false,
                citationstyles: Array.from(
                    this.dom.querySelectorAll(
                        ".citationstyles-value option:checked"
                    )
                )
                    .map(el => (el as HTMLOptionElement).value)
                    .slice(0, 30),
                papersizes: Array.from(
                    this.dom.querySelectorAll(
                        ".papersizes-value option:checked"
                    )
                ).map(el => (el as HTMLOptionElement).value),
                code_languages: Array.from(
                    this.dom.querySelectorAll(
                        ".code-languages-value option:checked"
                    )
                ).map(el => (el as HTMLOptionElement).value),
                code_categories: Array.from(
                    this.dom.querySelectorAll(
                        ".code-categories-value .code-category:checked"
                    )
                ).reduce<Record<string, {counter: number; enabled: boolean}>>(
                    (obj, el) => {
                        obj[(el as HTMLInputElement).value] = {
                            counter: 0,
                            enabled: true
                        }
                        return obj
                    },
                    {}
                ),
                bibliography_header: Array.from(
                    this.dom.querySelectorAll(".bibliography-header-value tr")
                ).reduce<Record<string, string>>((stringObj, trEl) => {
                    const inputEl = (trEl as HTMLElement).querySelector(
                        "input"
                    ) as HTMLInputElement
                    if (!inputEl.value.length) {
                        return stringObj
                    }
                    const selectEl = (trEl as HTMLElement).querySelector(
                        "select"
                    ) as HTMLSelectElement
                    stringObj[selectEl.value] = inputEl.value
                    return stringObj
                }, {}),
                id_types: Array.from(
                    this.dom.querySelectorAll(".id-types-value tr")
                ).reduce<Array<{label: string; regex?: string}>>(
                    (types, trEl) => {
                        const labelInput = (trEl as HTMLElement).querySelector(
                            ".id-type-label"
                        ) as HTMLInputElement
                        const regexInput = (trEl as HTMLElement).querySelector(
                            ".id-type-regex"
                        ) as HTMLInputElement
                        const label = labelInput?.value.trim()
                        const regex = regexInput?.value.trim()
                        if (label) {
                            // Validate regex only if one is provided
                            if (regex) {
                                try {
                                    new RegExp(regex)
                                } catch (_e) {
                                    valid = false
                                    errors.invalid_regex = gettext(
                                        "One or more contributor ID regexes are invalid."
                                    )
                                    regexInput.classList.add("error-element")
                                    regexInput.scrollIntoView({
                                        block: "center",
                                        behavior: "smooth"
                                    })
                                    return types
                                }
                            }
                            types.push({label, regex})
                        }
                        return types
                    },
                    []
                ),
                template: this.title
            }
        }
        if (!this.value.attrs.papersizes.length) {
            this.value.attrs.papersizes = ["A4"]
        }
        this.value.attrs.papersize = this.value.attrs.papersizes[0]
        if (!this.value.attrs.footnote_elements.length) {
            this.value.attrs.footnote_elements = ["paragraph"]
        }
        if (!this.value.attrs.languages.length) {
            this.value.attrs.languages = ["en-US"]
        }
        if (
            this.value.attrs.language !== false &&
            !this.value.attrs.languages.includes(this.value.attrs.language)
        ) {
            this.value.attrs.language = this.value.attrs.languages[0]
        }
        if (!this.value.attrs.citationstyles.length) {
            this.value.attrs.citationstyles = ["apa"]
        }
        if (
            this.value.attrs.citationstyle !== false &&
            !this.value.attrs.citationstyles.includes(
                this.value.attrs.citationstyle
            )
        ) {
            this.value.attrs.language = this.value.attrs.citationstyles[0]
        }

        return {
            valid,
            title: this.title,
            value: toMiniJSON(
                docSchema.nodeFromJSON(this.value)
            ) as unknown as FidusNode,
            errors,
            import_id: importId
        }
    }

    setupInitialEditors() {
        Array.from(
            this.dom.querySelectorAll(
                ".to-container .doc-part-block:not(.fixed)"
            )
        ).forEach((el, index) => {
            const value = this.value.content[index + 1], // offset by title
                attrs = value.attrs || {},
                help = attrs.help,
                initial = attrs.initial,
                type = value.type
            this.setupEditors(el as HTMLElement, type, help, initial)
        })
    }

    /**
     * Close every open pulldown menu of the designer.
     *
     * @param except A menu that should stay open.
     */
    closeMenus(except?: Element | null) {
        this.dom.querySelectorAll(".fw-pulldown.fw-open").forEach(menu => {
            if (except && menu.contains(except)) {
                return
            }
            menu.classList.remove("fw-open")
            const button = menu.parentElement?.querySelector(
                ".part-menu-button, .add-part-button"
            )
            button?.setAttribute("aria-expanded", "false")
            this.dom
                .querySelectorAll('.insert-part-after[aria-expanded="true"]')
                .forEach(btn => btn.setAttribute("aria-expanded", "false"))
        })
    }

    /** Position the add-part menu below the button that opened it. */
    positionAddMenu(anchor: HTMLElement) {
        const menu = this.dom.querySelector(
            ".add-part-pulldown"
        ) as HTMLElement | null
        if (!menu) {
            return
        }
        const rect = anchor.getBoundingClientRect()
        const menuWidth = menu.offsetWidth || 200
        const viewportWidth = window.innerWidth || 1024
        menu.style.position = "fixed"
        menu.style.right = "auto"
        menu.style.left = `${Math.max(
            8,
            Math.min(rect.left, viewportWidth - menuWidth - 8)
        )}px`
        menu.style.top = `${rect.bottom + 6}px`
    }

    /**
     * Open a pulldown menu and close all others. Menus follow the fwtoolkit
     * contract: they are hidden by default and shown with the `fw-open` class.
     */
    openMenu(menu: Element) {
        const wasOpen = menu.classList.contains("fw-open")
        this.closeMenus()
        if (wasOpen) {
            return
        }
        menu.classList.add("fw-open")
        const button = menu.parentElement?.querySelector(
            ".part-menu-button, .add-part-button"
        )
        button?.setAttribute("aria-expanded", "true")
    }

    closeAddMenu() {
        this.closeMenus()
    }

    /** Notify the host that the template has been changed. */
    markChanged() {
        this.onChange?.()
    }

    /** Append a new part card of the given type to the structure list. */
    addPart(type: string) {
        const source = this.dom.querySelector(
            `.from-container .doc-part-block[data-type="${type}"]`
        ) as HTMLElement | null
        const container = this.dom.querySelector(
            ".to-container"
        ) as HTMLElement | null
        if (!source || !container) {
            return
        }
        const clone = source.cloneNode(true) as HTMLElement
        clone.classList.remove("hidden")
        container.appendChild(clone)
        this.setupEditors(clone, type)
        this.decoratePartBlocks()
        this.markChanged()
        clone.scrollIntoView({block: "nearest", behavior: "smooth"})
    }

    /** Insert a new part card of the given type after the anchor card. */
    addPartAfter(type: string, anchor: HTMLElement) {
        const source = this.dom.querySelector(
            `.from-container .doc-part-block[data-type="${type}"]`
        ) as HTMLElement | null
        if (!source || !anchor.parentElement) {
            return
        }
        const clone = source.cloneNode(true) as HTMLElement
        clone.classList.remove("hidden")
        anchor.after(clone)
        this.setupEditors(clone, type)
        this.decoratePartBlocks()
        this.markChanged()
        clone.scrollIntoView({block: "nearest", behavior: "smooth"})
    }

    setupEditors(
        el: HTMLElement,
        type: string,
        help: unknown = false,
        initial: unknown = false
    ) {
        const helpEl = el.querySelector(".instructions")
        if (!helpEl) {
            return
        }
        const helpDoc = help
                ? helpSchema.nodeFromJSON({
                      type: "doc",
                      content: help as unknown[]
                  })
                : helpSchema.nodes.doc.createAndFill(),
            helpView = new EditorView(helpEl as HTMLElement, {
                state: EditorState.create({
                    doc: helpDoc as Node,
                    plugins: [
                        buildInputRules(helpSchema),
                        keymap(buildKeymap(helpSchema)),
                        keymap(baseKeymap),
                        gapCursor(),
                        menuBar({
                            floating: false,
                            content: helpMenuContent
                        }),
                        history()
                    ]
                })
            })
        this.editors.push([helpEl as HTMLElement, helpView])
        const plugins = [
            new Plugin({
                // Adding heading IDs to all new headings.
                appendTransaction: (trs, oldState, newState) => {
                    if (trs.every(tr => !tr.steps.length)) {
                        return
                    }
                    return addHeadingIds(oldState, newState, this.editors)
                }
            })
        ]
        let menuContent: MenuElement[][] = [],
            schema: Schema | undefined
        switch (type) {
            case "richtext_part":
                schema = richtextPartSchema
                menuContent = richtextMenuContent
                plugins.push(tableEditing())
                break
            case "table_part":
                schema = tablePartSchema
                menuContent = tableMenuContent
                plugins.push(tableEditing())
                break
            case "heading_part":
                schema = headingPartSchema
                menuContent = headingMenuContent
                break
            case "tags_part":
                schema = tagsPartSchema
                plugins.push(
                    new Plugin({
                        props: {
                            nodeViews: {
                                tags_part: (node, view, getPos) =>
                                    new TagsPartView(node, view, getPos)
                            }
                        }
                    })
                )
                break
            case "contributors_part":
                schema = contributorsPartSchema
                plugins.push(
                    new Plugin({
                        props: {
                            nodeViews: {
                                contributors_part: (node, view, getPos) =>
                                    new ContributorsPartView(node, view, getPos)
                            }
                        }
                    })
                )
                break
            default:
                break
        }

        if (!schema) {
            return
        }
        plugins.unshift(
            buildInputRules(schema),
            keymap(buildKeymap(schema)),
            keymap(baseKeymap),
            gapCursor(),
            menuBar({
                floating: false,
                content: menuContent
            }),
            history()
        )
        const initialEl = el.querySelector(".initial") as HTMLElement,
            doc = initial
                ? schema.nodeFromJSON({
                      type: "doc",
                      content: [
                          {
                              type: type,
                              content: initial as unknown[]
                          }
                      ]
                  })
                : schema.nodes.doc.createAndFill()
        let state = EditorState.create({
            doc: doc as Node,
            plugins
        })
        const addedHeadings = addHeadingIds(state, state, this.editors)
        if (addedHeadings) {
            state = state.apply(addedHeadings)
        }
        const initialView = new EditorView(initialEl, {state})
        this.editors.push([initialEl, initialView])
    }

    getEditorValue(el: HTMLElement, initial = false): FidusNode[] | false {
        const editor = this.editors.find(editor => editor[0] === el)
        if (!editor) {
            return false
        }
        const state = editor[1].state
        // Only return if there is more content that a recently initiated doc
        // would have. The number varies between part types.
        const firstChild = state.doc.firstChild
        if (!firstChild) {
            return false
        }
        if (
            firstChild.type.name === "heading_part" ||
            state.doc.nodeSize >
                state.schema.nodes.doc.createAndFill()!.nodeSize
        ) {
            return initial
                ? noTrack(firstChild.toJSON()).content || false
                : noTrack(state.doc.toJSON()).content || false
        }
        return false
    }

    close() {
        this.dom.innerHTML = ""
        document.removeEventListener("scroll", this.listeners.onScroll)
        document.removeEventListener("click", this.listeners.onDocumentClick)
    }

    bind() {
        const fromContainer = this.dom.querySelector(
            ".from-container"
        ) as HTMLElement
        const toContainer = this.dom.querySelector(
            ".to-container"
        ) as HTMLElement
        if (fromContainer) {
            // The palette is a clone source: its cards are never dragged
            // themselves, so the header is a fine handle here.
            new sortable(fromContainer, {
                group: {
                    name: "document",
                    pull: "clone",
                    put: false
                },
                sort: false,
                handle: ".doc-part-header"
            })
        }
        if (toContainer) {
            new sortable(toContainer, {
                group: {
                    name: "document",
                    pull: true,
                    put: true
                },
                // Only the grip starts a drag. The header also holds the ID
                // and title inputs, which must stay typeable.
                handle: ".drag-handle",
                // The fixed Title card is the first child and must stay on top.
                filter: ".fixed",
                draggable: ".doc-part-block:not(.fixed)",
                onAdd: event => {
                    this.setupEditors(
                        event.item,
                        event.item.dataset.type as string
                    )
                    this.decoratePartBlocks()
                    this.markChanged()
                },
                onStart: () => this.closeAddMenu()
            })
        }

        // Any form field or ProseMirror edit inside the designer marks the
        // template as changed (the events bubble up from all inputs,
        // selects and contenteditables).
        this.dom.addEventListener("input", () => this.markChanged())
        this.dom.addEventListener("change", () => this.markChanged())

        this.dom.addEventListener("click", event => {
            const el: {target?: HTMLElement} = {}
            switch (true) {
                case findTarget(event, ".add-part-button", el):
                    event.preventDefault()
                    this.insertAfterAnchor = null
                    this.positionAddMenu(el.target as HTMLElement)
                    this.openMenu(
                        this.dom.querySelector(".add-part-pulldown") as Element
                    )
                    break
                case findTarget(event, ".insert-part-after", el):
                    event.preventDefault()
                    this.insertAfterAnchor = el.target!.closest(
                        ".doc-part-block"
                    ) as HTMLElement
                    this.positionAddMenu(el.target as HTMLElement)
                    this.openMenu(
                        this.dom.querySelector(".add-part-pulldown") as Element
                    )
                    break
                case findTarget(event, ".part-menu-button", el):
                    event.preventDefault()
                    this.openMenu(
                        el
                            .target!.closest(".part-card-actions")!
                            .querySelector(".part-menu") as Element
                    )
                    break
                case findTarget(event, ".add-part-item", el): {
                    event.preventDefault()
                    this.closeAddMenu()
                    const type = el.target!.dataset.type as string
                    if (this.insertAfterAnchor) {
                        this.addPartAfter(type, this.insertAfterAnchor)
                        this.insertAfterAnchor = null
                    } else {
                        this.addPart(type)
                    }
                    break
                }
                case findTarget(event, ".doc-part-block .delete-part", el): {
                    event.preventDefault()
                    this.closeMenus()
                    const block = el.target!.closest(
                        ".doc-part-block"
                    ) as HTMLElement
                    if (block && !block.classList.contains("fixed")) {
                        block.remove()
                        this.markChanged()
                    }
                    break
                }
                case findTarget(event, ".doc-part-block .configure", el): {
                    event.preventDefault()
                    this.closeMenus()
                    const attrs = el
                        .target!.closest(".doc-part-block")!
                        .querySelector(".attrs")
                    attrs?.classList.toggle("hidden")
                    break
                }
                case findTarget(
                    event,
                    ".bibliography-header-value .fa-plus-circle",
                    el
                ):
                    event.preventDefault()
                    this.getCurrentValue()
                    this.dom.querySelector(
                        ".bibliography-header-value"
                    )!.innerHTML = bibliographyHeaderTemplate({
                        bibliography_header: Object.assign(
                            {},
                            this.value.attrs.bibliography_header,
                            {zzz: ""}
                        ) // 'zzz' so that the entry is added at the of the list
                    })
                    break
                case findTarget(
                    event,
                    ".bibliography-header-value .fa-minus-circle",
                    el
                ): {
                    event.preventDefault()
                    const trEl = el.target!.closest("tr")
                    trEl!.parentElement!.removeChild(trEl!)
                    break
                }
                case findTarget(event, ".id-types-value .fa-plus-circle", el):
                    event.preventDefault()
                    this.getCurrentValue()
                    this.dom.querySelector(".id-types-value")!.innerHTML =
                        idTypesTemplate({
                            id_types: (this.value.attrs.id_types || []).concat([
                                {label: "", regex: ""}
                            ])
                        })
                    break
                case findTarget(
                    event,
                    ".id-types-value .fa-minus-circle",
                    el
                ): {
                    event.preventDefault()
                    const trEl = el.target!.closest("tr")
                    trEl!.parentElement!.removeChild(trEl!)
                    break
                }
                case findTarget(event, "button.document-style", el): {
                    event.preventDefault()
                    const id = Number.parseInt(el.target!.dataset.id as string)
                    const style = this.documentStyles.find(
                        style => style.pk === id
                    )
                    const dialog = new DocumentStyleDialog(
                        id,
                        style,
                        this.id,
                        this.documentStyles,
                        () =>
                            (this.dom.querySelector(
                                ".document-styles"
                            )!.innerHTML = documentStylesTemplate({
                                documentStyles: this.documentStyles
                            })),
                        this.documentTemplateApi
                    )
                    dialog.init()
                    break
                }
                case findTarget(event, "button.export-template", el): {
                    event.preventDefault()
                    const id = Number.parseInt(el.target!.dataset.id as string)
                    const template = this.exportTemplates.find(
                        template => template.pk === id
                    )
                    const {value, valid} = this.getCurrentValue()
                    if (valid) {
                        const dialog = new ExportTemplateDialog(
                            id,
                            template,
                            this.id,
                            this.exportTemplates,
                            () =>
                                (this.dom.querySelector(
                                    ".export-templates"
                                )!.innerHTML = exportTemplatesTemplate({
                                    exportTemplates: this.exportTemplates
                                })),
                            value as unknown as DocumentTemplateValue,
                            this.documentTemplateApi
                        )
                        dialog.init()
                    }
                    break
                }
                default:
                    break
            }
        })

        document.addEventListener("scroll", this.listeners.onScroll)
        document.addEventListener("click", this.listeners.onDocumentClick)

        this.dom
            .querySelector(".languages-value")!
            .addEventListener("change", () => {
                this.getCurrentValue()
                this.dom.querySelector(".language-value")!.innerHTML =
                    languageTemplate(
                        this.value.attrs as unknown as {
                            language?: string
                            languages?: string[]
                        }
                    )
            })

        this.dom
            .querySelector(".citationstyles-value")!
            .addEventListener("change", () => {
                const checkedElements = Array.from(
                    this.dom.querySelectorAll(
                        ".citationstyles-value option:checked"
                    )
                )
                this.getCurrentValue()
                if (
                    checkedElements.length >
                    this.value.attrs.citationstyles.length
                ) {
                    // Selected more than the max limit. We deselect the remaining.
                    checkedElements.forEach(el => {
                        if (
                            !this.value.attrs.citationstyles.includes(
                                (el as HTMLOptionElement).value
                            )
                        ) {
                            ;(el as HTMLOptionElement).selected = false
                        }
                    })
                }
                this.dom.querySelector(".citationstyle-value")!.innerHTML =
                    citationstyleTemplate(
                        this.value.attrs as unknown as {
                            citationstyle?: string
                            citationstyles?: string[]
                        },
                        this.citationStyles
                    )
            })
    }

    onScroll() {
        const fromContainer = this.dom.querySelector(
                ".from-container"
            ) as HTMLElement,
            toContainer = this.dom.querySelector(
                ".to-container"
            ) as HTMLElement,
            fromRect = fromContainer.getBoundingClientRect(),
            toRect = toContainer.getBoundingClientRect()
        if (toRect.height + 25 + fromRect.top > 0) {
            const contentSize = 6 * 61, // 61px for each content type.
                maxPadding = toRect.height - contentSize - 20 // 20px for padding bottom
            fromContainer.style.paddingTop = `${Math.min(10 - Math.min(fromRect.top, 0), maxPadding)}px`
        }
    }
}
