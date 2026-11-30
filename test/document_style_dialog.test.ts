import {beforeEach, describe, expect, jest, test} from "@jest/globals"

import type {
    AttachmentItem,
    AttachmentListOptions,
    DialogOptions
} from "fwtoolkit"

import type {
    DocumentStyle,
    DocumentTemplateApi,
    SaveDocumentStyleResponse
} from "../src/types.js"

const dialogs: MockDialog[] = []
const attachmentLists: MockAttachmentList[] = []

class MockDialog {
    readonly options: DialogOptions
    readonly dialogEl = document.createElement("div")
    isOpen = false

    constructor(options: DialogOptions) {
        this.options = options
    }

    open(): void {
        this.dialogEl.innerHTML = this.options.body ?? ""
        document.body.appendChild(this.dialogEl)
        this.isOpen = true
        dialogs.push(this)
    }

    close(): void {
        if (!this.isOpen) {
            return
        }
        this.isOpen = false
        this.dialogEl.remove()
        if (this.options.onClose) {
            this.options.onClose()
        }
    }
}

class MockAttachmentList {
    readonly options: AttachmentListOptions
    items: AttachmentItem[]
    setItemsCount = 0
    destroyCount = 0

    constructor(options: AttachmentListOptions) {
        this.options = options
        this.items = (options.items ?? []).map(item => ({...item}))
        attachmentLists.push(this)
    }

    getValue(): AttachmentItem[] {
        return this.items.map(item => ({...item}))
    }

    setItems(items: AttachmentItem[]): void {
        this.items = items.map(item => ({...item}))
        this.setItemsCount++
    }

    destroy(): void {
        this.destroyCount++
        this.options.dom.replaceChildren()
    }

    remove(id: string): void {
        const index = this.items.findIndex(item => item.id === id)
        if (index === -1) {
            return
        }
        const [item] = this.items.splice(index, 1)
        this.options.onChange?.(this.getValue())
        this.options.onRemove?.({...item})
    }
}

jest.unstable_mockModule("fwtoolkit", () => ({
    AttachmentList: MockAttachmentList,
    Dialog: MockDialog,
    escapeText: (text: string) => text,
    findTarget: (
        event: Event,
        selector: string,
        target: {target?: Element | null} = {}
    ) => {
        target.target = (event.target as Element).closest(selector)
        if (target.target) {
            event.stopPropagation()
            return true
        }
        return false
    },
    gettext: (text: string) => text
}))

const {DocumentStyleDialog} = await import("../src/document_style_dialog.js")

const createStyle = (
    files: Array<[string, string]> = [["/styles/main.css", "main.css"]]
): DocumentStyle => ({
    pk: 7,
    fields: {
        title: "Example style",
        slug: "example-style",
        contents: "body { color: black; }",
        documentstylefile_set: files
    }
})

const createDialog = (style?: DocumentStyle) => {
    const saveDocumentStyle = jest.fn(
        (_data: Record<string, unknown>, _files?: Record<string, unknown>) =>
            new Promise<SaveDocumentStyleResponse>(() => {})
    )
    const api = {saveDocumentStyle} as unknown as DocumentTemplateApi
    const styleDialog = new DocumentStyleDialog(
        style?.pk ?? 0,
        style,
        42,
        style ? [style] : [],
        jest.fn(),
        api
    )
    styleDialog.init()
    return {
        styleDialog,
        dialog: dialogs[dialogs.length - 1],
        attachments: attachmentLists[attachmentLists.length - 1],
        saveDocumentStyle
    }
}

const selectFile = (dialog: MockDialog, file: File) => {
    const input = dialog.dialogEl.querySelector<HTMLInputElement>(
        ".fw-media-file-input"
    )!
    Object.defineProperty(input, "files", {
        configurable: true,
        value: [file]
    })
    input.dispatchEvent(new Event("change"))
}

beforeEach(() => {
    jest.clearAllMocks()
    document.body.replaceChildren()
    dialogs.length = 0
    attachmentLists.length = 0
})

describe("DocumentStyleDialog attachments", () => {
    test("mounts existing files with unique opaque ids and unchanged links", () => {
        const style = createStyle([
            ["/styles/one.css", "shared.css"],
            ["/styles/two.css", "shared.css"]
        ])
        const {dialog, attachments} = createDialog(style)

        expect(dialog.dialogEl.querySelector(".document-style-files")).toBe(
            attachments.options.dom
        )
        expect(attachments.items).toEqual([
            {
                id: expect.any(String),
                name: "shared.css",
                url: "/styles/one.css"
            },
            {
                id: expect.any(String),
                name: "shared.css",
                url: "/styles/two.css"
            }
        ])
        expect(attachments.items[0].id).not.toBe(attachments.items[1].id)
        expect(attachments.items[0].id).not.toContain("shared.css")
        expect(attachments.items[1].id).not.toContain("shared.css")
        expect(attachments.options.onOpen).toBeUndefined()
    })

    test("adds selected files with metadata and rejects duplicate names", () => {
        const {styleDialog, dialog, attachments} = createDialog()
        const input = dialog.dialogEl.querySelector<HTMLInputElement>(
            ".fw-media-file-input"
        )!
        const inputClick = jest
            .spyOn(input, "click")
            .mockImplementation(() => {})
        const selectButton = dialog.dialogEl.querySelector<HTMLButtonElement>(
            ".fw-media-select-button"
        )!

        selectButton.click()
        expect(inputClick).toHaveBeenCalledTimes(1)

        const file = new File(["body"], "theme.css", {type: "text/css"})
        selectFile(dialog, file)

        expect(styleDialog.addedFiles).toEqual([file])
        expect(attachments.items).toEqual([
            {
                id: expect.any(String),
                name: "theme.css",
                size: file.size,
                type: "text/css"
            }
        ])
        const addedId = attachments.items[0].id

        selectFile(
            dialog,
            new File(["different"], "theme.css", {type: "text/css"})
        )

        expect(styleDialog.addedFiles).toEqual([file])
        expect(attachments.items).toHaveLength(1)
        expect(attachments.items[0].id).toBe(addedId)
        expect(attachments.setItemsCount).toBe(1)
        expect(
            dialog.dialogEl.querySelector("ul.fw-errorlist")?.textContent
        ).toBe("A file with the same name exists already.")
    })

    test("reconciles existing and new removals by identity in the save payload", () => {
        const style = createStyle([
            ["/styles/old.css", "old.css"],
            ["/styles/keep.css", "keep.css"]
        ])
        const {styleDialog, dialog, attachments, saveDocumentStyle} =
            createDialog(style)
        const first = new File(["first"], "first.css", {type: "text/css"})
        const second = new File(["second"], "second.css", {type: "text/css"})
        selectFile(dialog, first)
        selectFile(dialog, second)

        const existingId = attachments.items[0].id
        const retainedExistingId = attachments.items[1].id
        const firstId = attachments.items[2].id
        const secondId = attachments.items[3].id

        attachments.remove(existingId)
        expect(styleDialog.deletedFiles).toEqual(["old.css"])
        expect(styleDialog.addedFiles).toEqual([first, second])
        expect(attachments.items.map(item => item.id)).toEqual([
            retainedExistingId,
            firstId,
            secondId
        ])

        attachments.remove(secondId)
        expect(styleDialog.addedFiles).toEqual([first])
        expect(styleDialog.addedFiles[0]).toBe(first)
        expect(attachments.items.map(item => item.id)).toEqual([
            retainedExistingId,
            firstId
        ])

        const saveButton = dialog.options.buttons?.find(
            button => button.text === "Save"
        )
        saveButton!.click!()

        expect(saveDocumentStyle).toHaveBeenCalledTimes(1)
        const [data, files] = saveDocumentStyle.mock.calls[0]
        expect(data).toEqual({
            id: 7,
            title: "Example style",
            slug: "example-style",
            contents: "body { color: black; }",
            template_id: 42,
            deleted_files: ["old.css"]
        })
        expect(files).toEqual({added_files: [first]})
        expect(data.deleted_files).toBe(styleDialog.deletedFiles)
        expect(files?.added_files).toBe(styleDialog.addedFiles)
    })

    test("destroys AttachmentList when the dialog closes", () => {
        const {dialog, attachments} = createDialog(createStyle())
        const container = attachments.options.dom
        container.appendChild(document.createElement("span"))

        dialog.close()

        expect(dialog.isOpen).toBe(false)
        expect(attachments.destroyCount).toBe(1)
        expect(container.childElementCount).toBe(0)

        dialog.close()
        expect(attachments.destroyCount).toBe(1)
    })
})
