import {beforeEach, describe, expect, jest, test} from "@jest/globals"

import {instances as sortableInstances} from "./mocks/sortablejs.js"

/* The designer pulls in ProseMirror and the document schema. Both are
   irrelevant for the DOM-level behaviour tested here, so they are replaced by
   minimal stand-ins. */

jest.unstable_mockModule("prosemirror-commands", () => ({baseKeymap: {}}))
jest.unstable_mockModule("prosemirror-example-setup", () => ({
    buildInputRules: () => ({}),
    buildKeymap: () => ({})
}))
jest.unstable_mockModule("prosemirror-gapcursor", () => ({
    gapCursor: () => ({})
}))
jest.unstable_mockModule("prosemirror-history", () => ({
    history: () => ({})
}))
jest.unstable_mockModule("prosemirror-keymap", () => ({
    keymap: () => ({})
}))
jest.unstable_mockModule("prosemirror-menu", () => ({
    menuBar: () => ({})
}))
jest.unstable_mockModule("prosemirror-tables", () => ({
    tableEditing: () => ({})
}))
jest.unstable_mockModule("prosemirror-state", () => ({
    EditorState: class {
        static create(config: {doc: unknown; plugins?: unknown[]}) {
            return {
                doc: config.doc,
                plugins: config.plugins ?? [],
                apply: () => ({})
            }
        }
    },
    Plugin: class {
        constructor(props: Record<string, unknown>) {
            Object.assign(this, props)
        }
    }
}))
jest.unstable_mockModule("prosemirror-view", () => ({
    EditorView: class {
        dom: HTMLElement
        state: unknown
        constructor(dom: HTMLElement, props: {state: unknown}) {
            this.dom = dom
            this.state = props.state
        }
        destroy() {}
    }
}))

const fakeSchema = {
    nodeFromJSON: () => ({
        firstChild: null,
        descendants: () => {}
    }),
    nodes: {
        doc: {
            createAndFill: () => ({
                firstChild: null,
                descendants: () => {}
            })
        }
    }
}

jest.unstable_mockModule("../src/schema.js", () => ({
    contributorsPartSchema: fakeSchema,
    headingMenuContent: [],
    headingPartSchema: fakeSchema,
    helpMenuContent: [],
    helpSchema: fakeSchema,
    richtextMenuContent: [],
    richtextPartSchema: fakeSchema,
    tableMenuContent: [],
    tablePartSchema: fakeSchema,
    tagsPartSchema: fakeSchema
}))

const {DocumentTemplateDesigner} = await import("../src/designer.js")

const templateValue = {
    type: "doc",
    attrs: {
        import_id: "my-template",
        template: "My template",
        footnote_elements: ["paragraph"],
        footnote_marks: ["strong"],
        language: "en-US",
        languages: ["en-US"],
        citationstyle: "apa",
        citationstyles: ["apa"],
        papersizes: ["A4"],
        code_languages: [],
        code_categories: {},
        bibliography_header: {},
        id_types: []
    },
    content: [
        {type: "title", attrs: {}},
        {
            type: "heading_part",
            attrs: {
                id: "introduction",
                title: "Introduction",
                elements: ["heading1"],
                marks: ["strong"],
                locking: "false",
                optional: "false"
            }
        }
    ]
}

const createDesigner = (
    value: unknown = templateValue,
    options: {tabs?: boolean} = {}
) => {
    const dom = document.createElement("div")
    document.body.appendChild(dom)
    const designer = new DocumentTemplateDesigner(
        0,
        "My template",
        value as never,
        [],
        {apa: "APA"},
        [],
        dom,
        {} as never,
        options
    )
    designer.init()
    return {designer, dom}
}

const click = (element: Element) => {
    element.dispatchEvent(
        new MouseEvent("click", {bubbles: true, cancelable: true})
    )
}

const toContainerSortable = () =>
    sortableInstances.find(instance =>
        instance.el.classList.contains("to-container")
    )!

beforeEach(() => {
    document.body.replaceChildren()
    sortableInstances.length = 0
})

describe("DocumentTemplateDesigner structure cards", () => {
    test("the fixed title card is not draggable and offers only insert-after", () => {
        const {dom} = createDesigner()
        const fixed = dom.querySelector(".doc-part-block.fixed")!

        expect(fixed.querySelector(".drag-handle")).toBeNull()
        expect(fixed.querySelector(".part-card-actions")).toBeNull()
        expect(fixed.querySelector(".delete-part")).toBeNull()
        expect(fixed.querySelector(".insert-part-after")).not.toBeNull()

        const sortable = toContainerSortable()
        expect(sortable.options.draggable).toBe(".doc-part-block:not(.fixed)")
        expect(sortable.options.filter).toBe(".fixed")
    })

    test("cards use the design-5 field boxes, green side actions and title labels", () => {
        const {dom} = createDesigner()
        const card = dom.querySelector(
            ".to-container .doc-part-block:not(.fixed)"
        )!
        expect(card.querySelector(".doc-part-title")?.textContent).toContain(
            "Heading"
        )
        expect(card.querySelectorAll(".doc-part-field")).toHaveLength(2)
        expect(card.querySelector(".doc-part-field .id")).not.toBeNull()
        expect(card.querySelector(".doc-part-field .title")).not.toBeNull()
        expect(
            card.querySelector(".doc-part-side-actions .insert-part-after")
        ).not.toBeNull()
        expect(
            card.querySelector(".doc-part-side-actions .delete-part")
        ).not.toBeNull()
    })

    test("the fixed title card's insert-after adds a part directly after it", () => {
        const {dom} = createDesigner()
        const fixed = dom.querySelector(".to-container .doc-part-block.fixed")!
        const addMenu = dom.querySelector(".add-part-pulldown")!

        click(fixed.querySelector(".insert-part-after")!)
        click(
            addMenu.querySelector('.add-part-item[data-type="richtext_part"]')!
        )

        const cards = Array.from(
            dom.querySelectorAll(".to-container .doc-part-block")
        )
        expect(cards[0].classList.contains("fixed")).toBe(true)
        expect(cards[1].getAttribute("data-type")).toBe("richtext_part")
    })

    test("other cards are dragged by their grip, not by the header", () => {
        const {dom} = createDesigner()
        const card = dom.querySelector(
            ".to-container .doc-part-block:not(.fixed)"
        )!

        expect(card.querySelector(".drag-handle")).not.toBeNull()
        expect(toContainerSortable().options.handle).toBe(".drag-handle")
    })

    test("the card menu opens and the configure entry opens the settings", () => {
        const {dom} = createDesigner()
        const card = dom.querySelector(
            ".to-container .doc-part-block:not(.fixed)"
        )!
        const menu = card.querySelector(".part-menu")!
        const attrs = card.querySelector(".attrs")!

        expect(attrs.classList.contains("hidden")).toBe(true)

        click(card.querySelector(".part-menu-button")!)
        expect(menu.classList.contains("fw-open")).toBe(true)

        click(menu.querySelector(".configure")!)
        expect(attrs.classList.contains("hidden")).toBe(false)
        expect(menu.classList.contains("fw-open")).toBe(false)
    })

    test("the add element menu adds a decorated card", () => {
        const {dom} = createDesigner()
        const addMenu = dom.querySelector(".add-part-pulldown")!

        click(dom.querySelector(".add-part-button")!)
        expect(addMenu.classList.contains("fw-open")).toBe(true)

        click(
            addMenu.querySelector('.add-part-item[data-type="richtext_part"]')!
        )

        const cards = dom.querySelectorAll(".to-container .doc-part-block")
        expect(cards).toHaveLength(3)
        const added = cards[cards.length - 1]
        expect(added.getAttribute("data-type")).toBe("richtext_part")
        expect(added.querySelector(".drag-handle")).not.toBeNull()
        expect(added.querySelector(".part-card-actions")).not.toBeNull()
        expect(addMenu.classList.contains("fw-open")).toBe(false)
    })

    test("configuring a separator without settings panel does not throw", () => {
        const {dom} = createDesigner()
        const addMenu = dom.querySelector(".add-part-pulldown")!

        click(dom.querySelector(".add-part-button")!)
        click(
            addMenu.querySelector('.add-part-item[data-type="separator_part"]')!
        )

        const separator = dom.querySelector(
            '.to-container .doc-part-block[data-type="separator_part"]'
        )!
        // The separator has no settings panel, so the menu offers no
        // configure entry.
        expect(separator.querySelector(".configure")).toBeNull()

        // Even if a configure entry is triggered anyway, the handler must not
        // throw on the missing settings panel.
        const configure = document.createElement("span")
        configure.className = "configure"
        separator.appendChild(configure)
        expect(() => click(configure)).not.toThrow()
    })

    test("the tabbed designer keeps the input classes and hooks", () => {
        const {dom} = createDesigner(undefined, {tabs: true})

        // The three tabs are present.
        const tabs = Array.from(
            dom.querySelectorAll(".fw-tabs-nav .fw-tab-link")
        )
        expect(tabs).toHaveLength(3)

        // The hooks the designer relies on are unchanged.
        expect(dom.querySelector("input.title")).not.toBeNull()
        expect(dom.querySelector("input.import-id")).not.toBeNull()
        expect(dom.querySelector(".to-container")).not.toBeNull()
        expect(dom.querySelector(".from-container")).not.toBeNull()
        expect(dom.querySelector(".add-part-pulldown")).not.toBeNull()
    })

    test("the tabbed designer hides inactive tab panels", () => {
        const {dom} = createDesigner(undefined, {tabs: true})

        const panels = Array.from(
            dom.querySelectorAll<HTMLElement>(".fw-tab-content")
        )
        expect(panels).toHaveLength(3)
        // Only the first tab's panel is visible; the others must be
        // hidden by DialogTabs.bind() during init.
        expect(panels[0].style.display).not.toBe("none")
        expect(panels[1].style.display).toBe("none")
        expect(panels[2].style.display).toBe("none")

        // Clicking the second tab link shows its panel and hides the rest.
        const links = dom.querySelectorAll<HTMLElement>(
            ".fw-tabs-nav .fw-tab-link a"
        )
        links[1].click()
        expect(panels[0].style.display).toBe("none")
        expect(panels[1].style.display).not.toBe("none")
        expect(panels[2].style.display).toBe("none")
    })

    test("getCurrentValue round-trips a section's settings", () => {
        const {designer} = createDesigner()
        const result = designer.getCurrentValue()

        expect(result.valid).toBe(true)
        expect(result.import_id).toBe("my-template")
        expect(result.value.content).toHaveLength(2)
        expect(result.value.content[1]).toMatchObject({
            type: "heading_part",
            attrs: {
                id: "introduction",
                title: "Introduction",
                elements: ["heading1"],
                marks: ["strong"]
            }
        })
    })
})
