import type {FidusNode} from "@fiduswriter/document"
import {CATS} from "@fiduswriter/document/schema/i18n"
import {LANGUAGES, PAPER_SIZES} from "@fiduswriter/document/schema/const"
import {DialogTabs, escapeText, gettext, type DialogTab} from "fwtoolkit"

import type {
    ContributorIdType,
    DocumentTemplateValue,
    PartAttrs
} from "./types.js"

interface AllowedElementsOptions {
    isFootnote?: boolean
    isTable?: boolean
}

interface HeadingPartAttrs extends PartAttrs {
    elements?: string[]
    marks?: string[]
}

interface RichtextPartAttrs extends PartAttrs {
    elements?: string[]
    marks?: string[]
}

interface TablePartAttrs extends PartAttrs {
    elements?: string[]
    marks?: string[]
}

const allowedElementsTemplate = (
    {elements = []}: {elements?: string[]},
    {isFootnote = false, isTable = false}: AllowedElementsOptions = {}
) =>
    `<div class="label">
    ${gettext("Allowed elements")}
</div>
<label>
    <input type="checkbox" class="elements" value="paragraph" ${elements.includes("paragraph") ? "checked" : ""}/>
    ${gettext("Paragraph")}
</label>
<label>
    <input type="checkbox" class="elements" value="heading1" ${elements.includes("heading1") ? "checked" : ""}/>
    ${gettext("Heading 1")}
</label>
<label>
    <input type="checkbox" class="elements" value="heading2" ${elements.includes("heading2") ? "checked" : ""}/>
    ${gettext("Heading 2")}
</label>
<label>
    <input type="checkbox" class="elements" value="heading3" ${elements.includes("heading3") ? "checked" : ""}/>
    ${gettext("Heading 3")}
</label>
<label>
    <input type="checkbox" class="elements" value="heading4" ${elements.includes("heading4") ? "checked" : ""}/>
    ${gettext("Heading 4")}
</label>
<label>
    <input type="checkbox" class="elements" value="heading5" ${elements.includes("heading5") ? "checked" : ""}/>
    ${gettext("Heading 5")}
</label>
<label>
    <input type="checkbox" class="elements" value="heading6" ${elements.includes("heading6") ? "checked" : ""}/>
    ${gettext("Heading 6")}
</label>
${
    isFootnote
        ? ""
        : `<label>
        <input type="checkbox" class="elements" value="code_block" ${elements.includes("code_block") ? "checked" : ""}/>
        ${gettext("Code block")}
    </label>`
}
<label>
    <input type="checkbox" class="elements" value="figure" ${elements.includes("figure") ? "checked" : ""}/>
    ${gettext("Figure")}
</label>
<label>
    <input type="checkbox" class="elements" value="ordered_list" ${elements.includes("ordered_list") ? "checked" : ""}/>
    ${gettext("Ordered list")}
</label>
<label>
    <input type="checkbox" class="elements" value="bullet_list" ${elements.includes("bullet_list") ? "checked" : ""}/>
    ${gettext("Bullet list")}
</label>
<label>
    <input type="checkbox" class="elements" value="horizontal_rule" ${elements.includes("horizontal_rule") ? "checked" : ""}/>
    ${gettext("Horizontal rule")}
</label>
<label>
    <input type="checkbox" class="elements" value="equation" ${elements.includes("equation") ? "checked" : ""}/>
    ${gettext("Equation")}
</label>
<label>
    <input type="checkbox" class="elements" value="citation" ${elements.includes("citation") ? "checked" : ""}/>
    ${gettext("Citation")}
</label>
<label>
    <input type="checkbox" class="elements" value="cross_reference" ${elements.includes("cross_reference") ? "checked" : ""}/>
    ${gettext("Cross reference")}
</label>
<label>
    <input type="checkbox" class="elements" value="blockquote" ${elements.includes("blockquote") ? "checked" : ""}/>
    ${gettext("Blockquote")}
</label>
${
    isFootnote
        ? ""
        : `<label>
        <input type="checkbox" class="elements" value="footnote" ${elements.includes("footnote") ? "checked" : ""}/>
        ${gettext("Footnote")}
    </label>`
}
${
    isTable
        ? ""
        : `<label>
        <input type="checkbox" class="elements" value="table" ${elements.includes("table") ? "checked" : ""}/>
        ${gettext("Table")}
    </label>`
}`

const allowedMarksTemplate = ({marks = []}: {marks?: string[]}) =>
    `<div class="label">
    ${gettext("Allowed marks")}
</div>
<label>
    <input type="checkbox" class="marks" value="strong" ${marks.includes("strong") ? "checked" : ""}/>
    ${gettext("Strong")}
</label>
<label>
    <input type="checkbox" class="marks" value="em" ${marks.includes("em") ? "checked" : ""}/>
    ${gettext("Emphasis")}
</label>
<label>
    <input type="checkbox" class="marks" value="underline" ${marks.includes("underline") ? "checked" : ""}/>
    ${gettext("Underline")}
</label>
<label>
    <input type="checkbox" class="marks" value="link" ${marks.includes("link") ? "checked" : ""}/>
    ${gettext("Link")}
</label>
<label>
    <input type="checkbox" class="marks" value="sup" ${marks.includes("sup") ? "checked" : ""}/>
    ${gettext("Superscript")}
</label>
<label>
    <input type="checkbox" class="marks" value="sub" ${marks.includes("sub") ? "checked" : ""}/>
    ${gettext("Subscript")}
</label>
<label>
    <input type="checkbox" class="marks" value="code" ${marks.includes("code") ? "checked" : ""}/>
    ${gettext("Code")}
</label>`

const headingTemplate = ({
    id = "",
    title = "",
    elements = [
        "heading1",
        "heading2",
        "heading3",
        "heading4",
        "heading5",
        "heading6"
    ],
    marks = ["strong", "em", "underline", "link", "sup", "sub", "code"],
    locking = "false",
    optional = "false",
    language = false,
    metadata = false
}: Partial<HeadingPartAttrs>) =>
    `<div class="doc-part-block" data-type="heading_part">
    <div class="doc-part-header">
        <span class="doc-part-title">${gettext("Heading")}</span>
        <ul class="object-tools right">
            <li>
                <span class="link configure">${gettext("Configure")}</span>
            </li>
        </ul>
        <div class="doc-part-fields">
            <div class="doc-part-field">
                <input type="text" class="id fw-inline" value="${escapeText(id)}" placeholder=" " aria-label="${gettext("ID")}">
                <span class="doc-part-field-label">${gettext("ID")}</span>
            </div>
            <div class="doc-part-field">
                <input type="text" class="title fw-inline" value="${escapeText(title || "")}" placeholder=" " aria-label="${gettext("Title")}">
                <span class="doc-part-field-label">${gettext("Title")}</span>
            </div>
        </div>
    </div>
    <div class="attrs hidden">
        <div class="label">${gettext("Metadata function")}
            <select class="metadata">
                <option value="false" ${metadata === false ? "selected" : ""}>${gettext("None")}</option>
                <option value="subtitle" ${metadata === "subtitle" ? "selected" : ""}>${gettext("Subtitle")}</option>
                <option value="title" ${metadata === "title" ? "selected" : ""}>${gettext("Title (translated)")}</option>
            </select>
        </div>
        <div class="label">${gettext("Locking")}
            <select class="locking">
                <option value="false" ${locking === "false" ? "selected" : ""}>${gettext("User can change contents")}</option>
                <option value="fixed" ${locking === "fixed" ? "selected" : ""}>${gettext("User can not change contents")}</option>
                <option value="start" ${locking === "start" ? "selected" : ""}>${gettext("User can only add content")}</option>
            </select>
        </div>
        <div class="label">${gettext("Optional")}
            <select class="optional">
                <option value="false" ${optional === "false" ? "selected" : ""}>${gettext("Obligatory field")}</option>
                <option value="shown" ${optional === "shown" ? "selected" : ""}>${gettext("Optional, shown by default")}</option>
                <option value="hidden" ${optional === "hidden" ? "selected" : ""}>${gettext("Optional, not shown by default")}</option>
            </select>
        </div>
        <div class="label">
            ${gettext("Allowed headings")}
        </div>
        <label>
            <input type="checkbox" class="elements" value="heading1" ${elements.includes("heading1") ? "checked" : ""}/>
            ${gettext("Heading 1")}
        </label>
        <label>
            <input type="checkbox" class="elements" value="heading2" ${elements.includes("heading2") ? "checked" : ""}/>
            ${gettext("Heading 2")}
        </label>
        <label>
            <input type="checkbox" class="elements" value="heading3" ${elements.includes("heading3") ? "checked" : ""}/>
            ${gettext("Heading 3")}
        </label>
        <label>
            <input type="checkbox" class="elements" value="heading4" ${elements.includes("heading4") ? "checked" : ""}/>
            ${gettext("Heading 4")}
        </label>
        <label>
            <input type="checkbox" class="elements" value="heading5" ${elements.includes("heading5") ? "checked" : ""}/>
            ${gettext("Heading 5")}
        </label>
        <label>
            <input type="checkbox" class="elements" value="heading6" ${elements.includes("heading6") ? "checked" : ""}/>
            ${gettext("Heading 6")}
        </label>
        ${allowedMarksTemplate({marks})}
        <div class="label">${gettext("Language")}
            <select class="language">
                <option value="false" ${language === false ? "selected" : ""}>${gettext("Document language")}</option>
                ${LANGUAGES.map(
                    ([code, name]) =>
                        `<option value="${code}" ${language === code ? "selected" : ""}>${name}</option>`
                ).join("")}
            </select>
        </div>
        <div>
            <div class="label">${gettext("Initial content")}</div>
            <div class="initial"></div>
        </div>
        <div>
            <div class="label">${gettext("Instructions")}</div>
            <div class="instructions"></div>
        </div>
    </div>
</div>`

const contributorsTemplate = ({
    id = "",
    title = "",
    item_title = "",
    locking = "false",
    optional = "false",
    metadata = false
}: Partial<PartAttrs>) =>
    `<div class="doc-part-block" data-type="contributors_part">
    <div class="doc-part-header">
        <span class="doc-part-title">${gettext("Name list")}</span>
        <ul class="object-tools right">
            <li>
                <span class="link configure">${gettext("Configure")}</span>
            </li>
        </ul>
        <div class="doc-part-fields">
            <div class="doc-part-field">
                <input type="text" class="id fw-inline" value="${escapeText(id)}" placeholder=" " aria-label="${gettext("ID")}">
                <span class="doc-part-field-label">${gettext("ID")}</span>
            </div>
            <div class="doc-part-field">
                <input type="text" class="title fw-inline" value="${escapeText(title || "")}" placeholder=" " aria-label="${gettext("Title")}">
                <span class="doc-part-field-label">${gettext("Title")}</span>
            </div>
        </div>
    </div>
    <div class="attrs hidden">
        <div class="label">${gettext("Item title")} <input type="text" class="item_title fw-inline" value="${escapeText(item_title)}"></div>
        <div class="label">${gettext("Metadata function")}
            <select class="metadata">
                <option value="false" ${metadata === false ? "selected" : ""}>${gettext("None")}</option>
                <option value="authors" ${metadata === "authors" ? "selected" : ""}>${gettext("Authors")}</option>
                <option value="editors" ${metadata === "editors" ? "selected" : ""}>${gettext("Editors")}</option>
                <option value="translators" ${metadata === "translators" ? "selected" : ""}>${gettext("Translators")}</option>
                <option value="reviewers" ${metadata === "reviewers" ? "selected" : ""}>${gettext("Reviewers")}</option>
                <option value="contributors" ${metadata === "contributors" ? "selected" : ""}>${gettext("Contributors")}</option>
            </select>
        </div>
        <div class="label">${gettext("Locking")}
            <select class="locking">
                <option value="false" ${locking === "false" ? "selected" : ""}>${gettext("User can change contents")}</option>
                <option value="fixed" ${locking === "fixed" ? "selected" : ""}>${gettext("User can not change contents")}</option>
                <option value="start" ${locking === "start" ? "selected" : ""}>${gettext("User can only add content")}</option>
            </select>
        </div>
        <div class="label">${gettext("Optional")}
            <select class="optional">
                <option value="false" ${optional === "false" ? "selected" : ""}>${gettext("Obligatory field")}</option>
                <option value="shown" ${optional === "shown" ? "selected" : ""}>${gettext("Optional, shown by default")}</option>
                <option value="hidden" ${optional === "hidden" ? "selected" : ""}>${gettext("Optional, not shown by default")}</option>
            </select>
        </div>
        <div>
            <div class="label">${gettext("Initial content")}</div>
            <div class="initial"></div>
        </div>
        <div>
            <div class="label">${gettext("Instructions")}</div>
            <div class="instructions"></div>
        </div>
    </div>
</div>`

const richtextTemplate = ({
    id = "",
    title = "",
    elements = [
        "paragraph",
        "heading1",
        "heading2",
        "heading3",
        "heading4",
        "heading5",
        "heading6",
        "figure",
        "ordered_list",
        "bullet_list",
        "horizontal_rule",
        "equation",
        "citation",
        "cross_reference",
        "blockquote",
        "footnote"
    ],
    marks = ["strong", "em", "underline", "link", "sup", "sub", "code"],
    locking = "false",
    optional = "false",
    language = false,
    metadata = false
}: Partial<RichtextPartAttrs>) =>
    `<div class="doc-part-block" data-type="richtext_part">
    <div class="doc-part-header">
        <span class="doc-part-title">${gettext("Rich text")}</span>
        <ul class="object-tools right">
            <li>
                <span class="link configure">${gettext("Configure")}</span>
            </li>
        </ul>
        <div class="doc-part-fields">
            <div class="doc-part-field">
                <input type="text" class="id fw-inline" value="${escapeText(id)}" placeholder=" " aria-label="${gettext("ID")}">
                <span class="doc-part-field-label">${gettext("ID")}</span>
            </div>
            <div class="doc-part-field">
                <input type="text" class="title fw-inline" value="${escapeText(title || "")}" placeholder=" " aria-label="${gettext("Title")}">
                <span class="doc-part-field-label">${gettext("Title")}</span>
            </div>
        </div>
    </div>
    <div class="attrs hidden">
        <div class="label">${gettext("Metadata function")}
            <select class="metadata">
                <option value="false" ${metadata === false ? "selected" : ""}>${gettext("None")}</option>
                <option value="abstract" ${metadata === "abstract" ? "selected" : ""}>${gettext("Abstract")}</option>
                <option value="cases" ${metadata === "cases" ? "selected" : ""}>${gettext("Cases/Case Reports")}</option>
                <option value="conclusions" ${metadata === "conclusions" ? "selected" : ""}>${gettext("Conclusions/Comment")}</option>
                <option value="discussion" ${metadata === "discussion" ? "selected" : ""}>${gettext("Discussion/Interpretation")}</option>
                <option value="intro" ${metadata === "intro" ? "selected" : ""}>${gettext("Introduction/Synopsis")}</option>
                <option value="materials" ${metadata === "materials" ? "selected" : ""}>${gettext("Materials")}</option>
                <option value="methods" ${metadata === "methods" ? "selected" : ""}>${gettext("Methods/Methodology/Procedures")}</option>
                <option value="results" ${metadata === "results" ? "selected" : ""}>${gettext("Results/Statement of Findings")}</option>
                <option value="subjects" ${metadata === "subjects" ? "selected" : ""}>${gettext("Subjects/Participants/Patients")}</option>
                <option value="supplementary-material" ${metadata === "supplementary-material" ? "selected" : ""}>${gettext("Supplementary materials")}</option>
            </select>
        </div>
        <div class="label">${gettext("Locking")}
            <select class="locking">
                <option value="false" ${locking === "false" ? "selected" : ""}>${gettext("User can change contents")}</option>
                <option value="fixed" ${locking === "fixed" ? "selected" : ""}>${gettext("User can not change contents")}</option>
                <option value="start" ${locking === "start" ? "selected" : ""}>${gettext("User can only add content")}</option>
            </select>
        </div>
        <div class="label">${gettext("Optional")}
            <select class="optional">
                <option value="false" ${optional === "false" ? "selected" : ""}>${gettext("Obligatory field")}</option>
                <option value="shown" ${optional === "shown" ? "selected" : ""}>${gettext("Optional, shown by default")}</option>
                <option value="hidden" ${optional === "hidden" ? "selected" : ""}>${gettext("Optional, not shown by default")}</option>
            </select>
        </div>
        ${allowedElementsTemplate({elements})}
        ${allowedMarksTemplate({marks})}
        <div class="label">${gettext("Language")}
            <select class="language">
                <option value="false" ${language === false ? "selected" : ""}>${gettext("Document language")}</option>
                ${LANGUAGES.map(
                    ([code, name]) =>
                        `<option value="${code}" ${language === code ? "selected" : ""}>${name}</option>`
                ).join("")}
            </select>
        </div>
        <div>
            <div class="label">${gettext("Initial content")}</div>
            <div class="initial"></div>
        </div>
        <div>
            <div class="label">${gettext("Instructions")}</div>
            <div class="instructions"></div>
        </div>
    </div>
</div>`

const separatorTemplate = ({id = ""}: {id?: string}) =>
    `<div class="doc-part-block" data-type="separator_part">
    <div class="doc-part-header">
        <span class="doc-part-title">${gettext("Separator")}</span>
        <div class="doc-part-fields">
            <div class="doc-part-field">
                <input type="text" class="id fw-inline" value="${escapeText(id)}" placeholder=" " aria-label="${gettext("ID")}">
                <span class="doc-part-field-label">${gettext("ID")}</span>
            </div>
        </div>
    </div>
</div>`

const tagsTemplate = ({
    id = "",
    title = "",
    item_title = "",
    locking = "false",
    optional = "false",
    metadata = false
}: Partial<PartAttrs>) =>
    `<div class="doc-part-block" data-type="tags_part">
    <div class="doc-part-header">
        <span class="doc-part-title">${gettext("Tags")}</span>
        <ul class="object-tools right">
            <li>
                <span class="link configure">${gettext("Configure")}</span>
            </li>
        </ul>
        <div class="doc-part-fields">
            <div class="doc-part-field">
                <input type="text" class="id fw-inline" value="${escapeText(id)}" placeholder=" " aria-label="${gettext("ID")}">
                <span class="doc-part-field-label">${gettext("ID")}</span>
            </div>
            <div class="doc-part-field">
                <input type="text" class="title fw-inline" value="${escapeText(title || "")}" placeholder=" " aria-label="${gettext("Title")}">
                <span class="doc-part-field-label">${gettext("Title")}</span>
            </div>
        </div>
    </div>
    <div class="attrs hidden">
        <div class="label">${gettext("Item title")} <input type="text" class="item_title fw-inline" value="${escapeText(item_title)}"></div>
        <div class="label">${gettext("Metadata function")}
            <select class="metadata">
                <option value="false" ${metadata === false ? "selected" : ""}>${gettext("None")}</option>
                <option value="keywords" ${metadata === "keywords" ? "selected" : ""}>${gettext("Keywords")}</option>
            </select>
        </div>
        <div class="label">${gettext("Locking")}
            <select class="locking">
                <option value="false" ${locking === "false" ? "selected" : ""}>${gettext("User can change contents")}</option>
                <option value="fixed" ${locking === "fixed" ? "selected" : ""}>${gettext("User can not change contents")}</option>
                <option value="start" ${locking === "start" ? "selected" : ""}>${gettext("User can only add content")}</option>
            </select>
        </div>
        <div class="label">${gettext("Optional")}
            <select class="optional">
                <option value="false" ${optional === "false" ? "selected" : ""}>${gettext("Obligatory field")}</option>
                <option value="shown" ${optional === "shown" ? "selected" : ""}>${gettext("Optional, shown by default")}</option>
                <option value="hidden" ${optional === "hidden" ? "selected" : ""}>${gettext("Optional, not shown by default")}</option>
            </select>
        </div>
        <div>
            <div class="label">${gettext("Initial content")}</div>
            <div class="initial"></div>
        </div>
        <div>
            <div class="label">${gettext("Instructions")}</div>
            <div class="instructions"></div>
        </div>
    </div>
</div>`

const tableTemplate = ({
    id = "",
    title = "",
    elements = [
        "paragraph",
        "heading1",
        "heading2",
        "heading3",
        "heading4",
        "heading5",
        "heading6",
        "code_block",
        "figure",
        "ordered_list",
        "bullet_list",
        "horizontal_rule",
        "equation",
        "citation",
        "cross_reference",
        "blockquote",
        "footnote"
    ],
    marks = ["strong", "em", "underline", "link", "sup", "sub", "code"],
    locking = "false",
    optional = "false",
    language = false
}: Partial<TablePartAttrs>) =>
    `<div class="doc-part-block" data-type="table_part">
    <div class="doc-part-header">
        <span class="doc-part-title">${gettext("Table")}</span>
        <ul class="object-tools right">
            <li>
                <span class="link configure">${gettext("Configure")}</span>
            </li>
        </ul>
        <div class="doc-part-fields">
            <div class="doc-part-field">
                <input type="text" class="id fw-inline" value="${escapeText(id)}" placeholder=" " aria-label="${gettext("ID")}">
                <span class="doc-part-field-label">${gettext("ID")}</span>
            </div>
            <div class="doc-part-field">
                <input type="text" class="title fw-inline" value="${escapeText(title || "")}" placeholder=" " aria-label="${gettext("Title")}">
                <span class="doc-part-field-label">${gettext("Title")}</span>
            </div>
        </div>
    </div>
    <div class="attrs hidden">
        <div class="label">${gettext("Locking")}
            <select class="locking">
                <option value="false" ${locking === "false" ? "selected" : ""}>${gettext("User can change contents")}</option>
                <option value="fixed" ${locking === "fixed" ? "selected" : ""}>${gettext("User can not change contents")}</option>
                <option value="header" ${locking === "header" ? "selected" : ""}>${gettext("User can not change first row")}</option>
            </select>
        </div>
        <div class="label">${gettext("Optional")}
            <select class="optional">
                <option value="false" ${optional === "false" ? "selected" : ""}>${gettext("Obligatory field")}</option>
                <option value="shown" ${optional === "shown" ? "selected" : ""}>${gettext("Optional, shown by default")}</option>
                <option value="hidden" ${optional === "hidden" ? "selected" : ""}>${gettext("Optional, not shown by default")}</option>
            </select>
        </div>
        ${allowedElementsTemplate({elements}, {isTable: true})}
        ${allowedMarksTemplate({marks})}
        <div class="label">${gettext("Language")}
            <select class="language">
                <option value="false" ${language === false ? "selected" : ""}>${gettext("Document language")}</option>
                ${LANGUAGES.map(
                    ([code, name]) =>
                        `<option value="${code}" ${language === code ? "selected" : ""}>${name}</option>`
                ).join("")}
            </select>
        </div>
        <div>
            <div class="label">${gettext("Initial content")}</div>
            <div class="initial"></div>
        </div>
        <div>
            <div class="label">${gettext("Instructions")}</div>
            <div class="instructions"></div>
        </div>
    </div>
</div>`

const tocTemplate = ({
    id = "",
    title = "",
    optional = "false"
}: Partial<PartAttrs>) =>
    `<div class="doc-part-block" data-type="table_of_contents">
    <div class="doc-part-header">
        <span class="doc-part-title">${gettext("Table of Contents")}</span>
        <ul class="object-tools right">
            <li>
                <span class="link configure">${gettext("Configure")}</span>
            </li>
        </ul>
        <div class="doc-part-fields">
            <div class="doc-part-field">
                <input type="text" class="id fw-inline" value="${escapeText(id)}" placeholder=" " aria-label="${gettext("ID")}">
                <span class="doc-part-field-label">${gettext("ID")}</span>
            </div>
            <div class="doc-part-field">
                <input type="text" class="title fw-inline" value="${escapeText(title || "")}" placeholder=" " aria-label="${gettext("Title")}">
                <span class="doc-part-field-label">${gettext("Title")}</span>
            </div>
        </div>
    </div>
    <div class="attrs hidden">
        <div class="label">${gettext("Optional")}
            <select class="optional">
                <option value="false" ${optional === "false" ? "selected" : ""}>${gettext("Obligatory field")}</option>
                <option value="shown" ${optional === "shown" ? "selected" : ""}>${gettext("Optional, shown by default")}</option>
                <option value="hidden" ${optional === "hidden" ? "selected" : ""}>${gettext("Optional, not shown by default")}</option>
            </select>
        </div>
    </div>
</div>`

const footnoteTemplate = ({
    footnote_elements = [
        "paragraph",
        "heading1",
        "heading2",
        "heading3",
        "heading4",
        "heading5",
        "heading6",
        "figure",
        "ordered_list",
        "bullet_list",
        "horizontal_rule",
        "equation",
        "citation",
        "cross_reference",
        "blockquote",
        "table"
    ],
    footnote_marks = ["strong", "em", "underline", "link", "sup", "sub", "code"]
}: {
    footnote_elements?: string[]
    footnote_marks?: string[]
}) =>
    `<div class="doc-part-block attrs">${allowedElementsTemplate({elements: footnote_elements}, {isFootnote: true})}${allowedMarksTemplate({marks: footnote_marks})}</div>`

const citationstylesTemplate = (
    {citationstyles = ["apa"]}: {citationstyles?: string[]},
    allCitationStyles: Record<string, string>
) =>
    `<select multiple size=5>
${Object.entries(allCitationStyles)
    .map(
        ([key, value]) =>
            `<option value="${key}"${citationstyles.includes(key) ? " selected" : ""}>${value}</option>`
    )
    .join("")}
</select>`

export const citationstyleTemplate = (
    {
        citationstyle = "apa",
        citationstyles = ["apa"]
    }: {citationstyle?: string | false; citationstyles?: string[]},
    allCitationStyles: Record<string, string>
) => {
    if (citationstyle === false || !citationstyles.includes(citationstyle)) {
        citationstyle = citationstyles[0]
    }
    return `<select>
        ${citationstyles
            .map(
                key =>
                    `<option value="${key}"${citationstyle === key ? " selected" : ""}>${
                        allCitationStyles[key]
                    }</option>`
            )
            .join("")}
    </select>`
}

const languagesTemplate = ({
    languages = LANGUAGES.map(lang => lang[0])
}: {
    languages?: string[]
}) =>
    `<select multiple size=5>
${LANGUAGES.map(lang => `<option value="${lang[0]}"${languages.includes(lang[0]) ? " selected" : ""}>${lang[1]}</option>`).join("")}
</select>`

export const languageTemplate = ({
    language = "en-US",
    languages = LANGUAGES.map(lang => lang[0])
}: {
    language?: string | false
    languages?: string[]
}) => {
    if (language === false || !languages.includes(language)) {
        language = languages[0]
    }
    return `<select>
        ${LANGUAGES.filter(lang => languages.includes(lang[0]))
            .map(
                lang =>
                    `<option value="${lang[0]}"${language === lang[0] ? " selected" : ""}>${lang[1]}</option>`
            )
            .join("")}
    </select>`
}

const papersizesTemplate = ({
    papersizes = PAPER_SIZES.map(size => size[0])
}: {
    papersizes?: string[]
}) =>
    `<select multiple size=5>
${PAPER_SIZES.map(size => `<option value="${size[0]}"${papersizes.includes(size[0]) ? " selected" : ""}>${size[0]}</option>`).join("")}
</select>`

const languageSelector = (language: string) =>
    `<select>
${LANGUAGES.map(lang => `<option value="${lang[0]}"${language === lang[0] ? " selected" : ""}>${lang[1]}</option>`).join("")}
</select>`

export const bibliographyHeaderTemplate = ({
    bibliography_header = {zzz: ""}
}: {
    bibliography_header?: Record<string, string>
}) => {
    let translations = Object.entries(bibliography_header)
    if (!translations.length) {
        translations = [["zzz", ""]]
    }
    return `<table class="fw-dialog-table fw-small fw-input-list-wrapper">${translations
        .map(
            translation =>
                `<tr>
                    <td>${languageSelector(translation[0])}</td>
                    <td>
                        <input type="text" value="${escapeText(translation[1])}" >
                    </td>
                    <td class="input-field-list-ctrl">
                        <span class="fa-solid fa-minus-circle" tabindex="0"></span>&nbsp;<span class="fa-solid fa-plus-circle" tabindex="0"></span>
                    </td>
                </tr>`
        )
        .join("")}</table>`
}

export const idTypesTemplate = ({
    id_types = []
}: {
    id_types?: ContributorIdType[]
}) => {
    const types = id_types.length ? id_types : [{label: "", regex: ""}]
    return `<table class="fw-dialog-table fw-small fw-input-list-wrapper id-types-value">${types
        .map(
            type =>
                `<tr>
                    <td>
                        <input type="text" class="id-type-label" placeholder="${gettext("Label")}" value="${escapeText(type.label)}" >
                    </td>
                    <td>
                        <input type="text" class="id-type-regex" placeholder="${gettext("Regex")}" value="${escapeText(type.regex || "")}" >
                    </td>
                    <td class="input-field-list-ctrl">
                        <span class="fa-solid fa-minus-circle" tabindex="0"></span>&nbsp;<span class="fa-solid fa-plus-circle" tabindex="0"></span>
                    </td>
                </tr>`
        )
        .join("")}</table>`
}

const codeLanguagesTemplate = ({
    code_languages = [
        "javascript",
        "python",
        "java",
        "cpp",
        "c",
        "csharp",
        "php",
        "ruby",
        "go",
        "rust",
        "swift",
        "kotlin",
        "typescript",
        "html",
        "css",
        "sql",
        "bash",
        "shell",
        "r",
        "matlab",
        "scala",
        "perl",
        "lua",
        "haskell",
        "xml",
        "json",
        "yaml",
        "markdown"
    ]
}: {
    code_languages?: string[]
}) => {
    const allLanguages = [
        "javascript",
        "python",
        "java",
        "cpp",
        "c",
        "csharp",
        "php",
        "ruby",
        "go",
        "rust",
        "swift",
        "kotlin",
        "typescript",
        "html",
        "css",
        "sql",
        "bash",
        "shell",
        "r",
        "matlab",
        "scala",
        "perl",
        "lua",
        "haskell",
        "xml",
        "json",
        "yaml",
        "markdown"
    ]
    return `<select multiple size=10>
${allLanguages.map(lang => `<option value="${lang}"${code_languages.includes(lang) ? " selected" : ""}>${lang}</option>`).join("")}
</select>`
}

const codeCategoriesTemplate = ({
    code_categories = {}
}: {
    code_categories?: Record<string, {counter: number; enabled: boolean}>
}) => {
    const allCategories = Object.keys(CATS)
    const defaultCategories = {
        listing: {counter: 0, enabled: true},
        example: {counter: 0, enabled: true},
        snippet: {counter: 0, enabled: false},
        tutorial: {counter: 0, enabled: false},
        exercise: {counter: 0, enabled: false},
        exercise_solution: {counter: 0, enabled: false}
    }
    const categories = Object.assign({}, defaultCategories, code_categories)

    return `<div class="code-categories-config">
        <p>${gettext("Select which code block categories are available:")}</p>
        ${allCategories
            .map(cat => {
                const isCodeCategory = [
                    "listing",
                    "example",
                    "snippet",
                    "tutorial",
                    "exercise",
                    "exercise_solution"
                ].includes(cat)
                if (!isCodeCategory) {
                    return ""
                }
                const enabled = categories[cat]?.enabled || false
                return `<label>
                    <input type="checkbox" class="code-category" value="${cat}" ${enabled ? "checked" : ""}/>
                    ${CATS[cat]["en-US"] || cat}
                </label>`
            })
            .join("")}
    </div>`
}

const templateEditorValueTemplate = ({content}: {content: FidusNode[]}) =>
    content
        .map(docPart => {
            const attrs = (docPart.attrs || {}) as PartAttrs
            switch (docPart.type) {
                case "heading_part":
                    return headingTemplate(attrs)
                case "contributors_part":
                    return contributorsTemplate(attrs)
                case "richtext_part":
                    return richtextTemplate(attrs)
                case "tags_part":
                    return tagsTemplate(attrs)
                case "table_part":
                    return tableTemplate(attrs)
                case "table_of_contents":
                    return tocTemplate(attrs)
                case "separator_part":
                    return separatorTemplate(attrs)
                default:
                    return ""
            }
        })
        .join("")

export interface StyleLike {
    pk: number
    fields: {
        title: string
    }
}

export const documentStylesTemplate = ({
    documentStyles
}: {
    documentStyles: StyleLike[]
}) =>
    `${documentStyles
        .map(
            style => `<button class="fw-green fw-small fw-button fw-dialog-titlebar-button document-style" data-id="${style.pk}">
        ${escapeText(style.fields.title)}
    </button>`
        )
        .join("")}
<button class="fw-green fw-small fw-button fw-dialog-titlebar-button document-style" data-id="0">
    <i class="fa-solid fa-plus-circle"></i>
    ${gettext("Add new document style")}
</button>`

export const exportTemplatesTemplate = ({
    exportTemplates
}: {
    exportTemplates: StyleLike[]
}) =>
    `${exportTemplates
        .map(
            template => `<button class="fw-green fw-small fw-button fw-dialog-titlebar-button export-template" data-id="${template.pk}">
        ${escapeText(template.fields.title)}
    </button>`
        )
        .join("")}
<button class="fw-green fw-small fw-button fw-dialog-titlebar-button export-template" data-id="0">
    <i class="fa-solid fa-plus-circle"></i>
    ${gettext("Add new export template")}
</button>`

/**
 * The "Basic information" tab: the title and the import ID.
 */
export const basisSection = ({
    value,
    title
}: {
    value: DocumentTemplateValue
    title: string
}) =>
    `<table class="title-id"><tbody>
    <tr><td>${gettext("Title")}</td><td><input type="text" class="title vTextField fw-inline" value="${escapeText(title)}"></td></tr>
    <tr><td>${gettext("ID")}</td><td><input type="text" class="import-id vTextField fw-inline" value="${escapeText(value.attrs.import_id || "")}"></td></tr>
    </tbody></table>`

/**
 * The "Document structure" tab: the part cards and the element palette.
 */
export const structureSection = ({value}: {value: DocumentTemplateValue}) => {
    const parts = (value.content || []).filter(part => part.type !== "title")
    const hasParts = parts.length > 0
    return `<div class="document-structure">
        <div class="from-container">
            ${headingTemplate({})}
            ${contributorsTemplate({})}
            ${richtextTemplate({})}
            ${tagsTemplate({})}
            ${tableTemplate({})}
            ${tocTemplate({})}
            ${separatorTemplate({})}
        </div>
        <div class="to-column">
            <div class="to-container">
                <div class="doc-part-block fixed" data-type="initial">
                    <div class="doc-part-header">
                        <span class="doc-part-title">${gettext("Title")}</span>
                    </div>
                </div>
                ${templateEditorValueTemplate({content: value.content || []})}
            </div>
        </div>
        <div class="doc-structure-add${hasParts ? " doc-structure-add--with-parts" : ""}">
            <div class="add-part-menu">
                <button type="button" class="add-part-button" aria-haspopup="true" aria-expanded="false"${hasParts ? " hidden" : ""}>
                    <i class="fa-solid fa-circle-plus"></i> ${gettext("Add element")}
                </button>
                <div class="fw-pulldown add-part-pulldown"><ul>
                    <li><span class="fw-pulldown-item add-part-item" data-type="heading_part">${gettext("Heading")}</span></li>
                    <li><span class="fw-pulldown-item add-part-item" data-type="contributors_part">${gettext("Name list")}</span></li>
                    <li><span class="fw-pulldown-item add-part-item" data-type="richtext_part">${gettext("Rich text")}</span></li>
                    <li><span class="fw-pulldown-item add-part-item" data-type="tags_part">${gettext("Keywords")}</span></li>
                    <li><span class="fw-pulldown-item add-part-item" data-type="table_part">${gettext("Table")}</span></li>
                    <li><span class="fw-pulldown-item add-part-item" data-type="table_of_contents">${gettext("Table of contents")}</span></li>
                    <li><span class="fw-pulldown-item add-part-item" data-type="separator_part">${gettext("Separator")}</span></li>
                </ul></div>
            </div>
        </div>
    </div>`
}

/**
 * The "Settings/value" tab: the template settings.
 */
export const settingsSection = ({
    id,
    value,
    documentStyles,
    exportTemplates,
    citationStyles,
    manageStylesAndTemplates = true
}: {
    id: number
    value: DocumentTemplateValue
    documentStyles: StyleLike[]
    exportTemplates: StyleLike[]
    citationStyles: Record<string, string>
    /** Show the document style / export template management rows. */
    manageStylesAndTemplates?: boolean
}) =>
    `<table class="fw-data-table">
        <thead>
            <tr>
                <th>${gettext("Setting")}</th>
                <th>${gettext("Value")}</th>
            </tr>
        </thead>
        <tbody>
            <tr>
                <td>
                    ${gettext("Footnote specifications")}
                </td>
                <td class="footnote-value">
                    ${footnoteTemplate(value.attrs || {})}
                </td>
            </tr>
            <tr>
                <td>
                    ${gettext("Available languages")}
                </td>
                <td class="languages-value">
                    ${languagesTemplate(value.attrs || {})}
                </td>
            </tr>
            <tr>
                <td>
                    ${gettext("Default language")}
                </td>
                <td class="language-value">
                    ${languageTemplate(value.attrs || {})}
                </td>
            </tr>
            <tr>
                <td>
                    ${gettext("Permitted paper sizes")}
                </td>
                <td class="papersizes-value">
                    ${papersizesTemplate(value.attrs || {})}
                </td>
            </tr>
            <tr>
                <td>
                    ${gettext("Code block languages")}
                </td>
                <td class="code-languages-value">
                    ${codeLanguagesTemplate(value.attrs || {})}
                </td>
            </tr>
            <tr>
                <td>
                    ${gettext("Code block categories")}
                </td>
                <td class="code-categories-value">
                    ${codeCategoriesTemplate(value.attrs || {})}
                </td>
            </tr>
            <tr>
                <td>
                    ${gettext("Custom bibliography header")}
                </td>
                <td class="bibliography-header-value">
                    ${bibliographyHeaderTemplate(value.attrs || {})}
                </td>
            </tr>
            <tr>
                <td>
                    ${gettext("Contributor ID types")}
                </td>
                <td class="id-types-value">
                    ${idTypesTemplate(value.attrs || {})}
                </td>
            </tr>
            <tr>
                <td>
                    ${gettext("Available citation styles")}
                </td>
                <td class="citationstyles-value">
                    ${citationstylesTemplate(value.attrs || {}, citationStyles)}
                </td>
            </tr>
            <tr>
                <td>
                    ${gettext("Default citation style")}
                </td>
                <td class="citationstyle-value">
                    ${citationstyleTemplate(value.attrs || {}, citationStyles)}
                </td>
            </tr>
            ${
                id && manageStylesAndTemplates
                    ? `<tr>
                    <td>
                        ${gettext("Document styles")}
                    </td>
                    <td>
                        <div class="fw-dialog-buttonset document-styles">
                                ${documentStylesTemplate({documentStyles})}
                        </div>
                    </td>
                </tr>
                <tr>
                    <td>
                        ${gettext("Export templates")}
                    </td>
                    <td>
                        <div class="fw-dialog-buttonset export-templates">
                                ${exportTemplatesTemplate({exportTemplates})}
                        </div>
                    </td>
                </tr>`
                    : ""
            }
        </tbody>
    </table>`

export interface DocumentDesignerTemplateOptions {
    id: number
    value: DocumentTemplateValue
    title: string
    documentStyles: StyleLike[]
    exportTemplates: StyleLike[]
    citationStyles: Record<string, string>
    /** Show the document style / export template management rows. */
    manageStylesAndTemplates?: boolean
}

/**
 * The designer rendered as three tabs (boards 61–64).
 *
 * The tabs are a pure presentation change: the panes keep the input classes
 * (`.title`, `.import-id`) and the hooks (`.to-container`,
 * `.from-container`, `.add-part-pulldown`) the designer relies on.
 */
export const documentDesignerTabs = ({
    id,
    value,
    title,
    documentStyles,
    exportTemplates,
    citationStyles,
    manageStylesAndTemplates = true
}: DocumentDesignerTemplateOptions): {tabs: DialogTab[]; html: string} => {
    const tabs: DialogTab[] = [
        {
            id: "fw-designer-tab-basis",
            title: gettext("Basic information"),
            template: () => basisSection({value, title})
        },
        {
            id: "fw-designer-tab-structure",
            title: gettext("Document structure"),
            template: () => structureSection({value})
        },
        {
            id: "fw-designer-tab-settings",
            title: gettext("Settings/value"),
            template: () =>
                settingsSection({
                    id,
                    value,
                    documentStyles,
                    exportTemplates,
                    citationStyles,
                    manageStylesAndTemplates
                })
        }
    ]
    const dialogTabs = new DialogTabs(tabs, {
        containerId: "fw-designer-tabs"
    })
    return {tabs, html: dialogTabs.render()}
}

/**
 * The designer without tabs (one long form).
 *
 * Kept for hosts that pass `tabs: false`; the default page rendering uses
 * {@link documentDesignerTabs}.
 */
export const documentDesignerTemplate = ({
    id,
    value,
    title,
    documentStyles,
    exportTemplates,
    citationStyles,
    manageStylesAndTemplates = true
}: DocumentDesignerTemplateOptions): string =>
    `${basisSection({value, title})}
    ${structureSection({value})}
    ${settingsSection({
        id,
        value,
        documentStyles,
        exportTemplates,
        citationStyles,
        manageStylesAndTemplates
    })}`
