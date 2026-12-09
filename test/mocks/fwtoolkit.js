export class Dialog {}
export class DialogTabs {
    constructor(tabs, options = {}) {
        this.tabs = tabs
        this.options = options
    }

    render() {
        return `<div>
            <ul class="fw-tabs-nav">
                ${this.tabs
                    .map(
                        (tab, index) =>
                            `<li class="fw-tab-link ${index === 0 ? "fw-current-tab" : ""}"><a href="#" class="fw-tab-link-inner">${tab.title}</a></li>`
                    )
                    .join("")}
            </ul>
            ${this.tabs
                .map(
                    (tab, index) =>
                        `<div class="fw-tab-content fw-tabs-panel" id="dialog-tab-${index}">${tab.template()}</div>`
                )
                .join("")}
        </div>`
    }

    bind(container) {
        const links = Array.from(
            container.querySelectorAll(".fw-tabs-nav .fw-tab-link a")
        )
        links.forEach((link, index) => {
            link.addEventListener("click", event => {
                event.preventDefault()
                this.showTab(index, container)
            })
        })
        this.showTab(0, container)
    }

    showTab(index, container) {
        const tabContainer =
            container || document.getElementById(this.options.containerId)
        if (!tabContainer) {
            return
        }
        tabContainer
            .querySelectorAll(".fw-tabs-nav .fw-tab-link")
            .forEach((tabLink, tabIndex) => {
                if (tabIndex === index) {
                    tabLink.classList.add("fw-current-tab")
                } else {
                    tabLink.classList.remove("fw-current-tab")
                }
            })
        tabContainer.querySelectorAll(".fw-tab-content").forEach(contentEl => {
            contentEl.style.display =
                contentEl.id === `dialog-tab-${index}` ? "" : "none"
        })
        this.options.onShow?.(index)
    }
}
export class Datatable {}
export const get = () => {}
export const post = () => {}
export const baseBodyTemplate = () => ""
export const FeedbackTab = class {}
export const SiteMenu = class {}
export const escapeText = s => s
export const shortFileTitle = s => s
export const gettext = s => s
export const localizeDate = () => ""
export const addDropdown = () => {}
export const whenReady = () => Promise.resolve()
export const ensureCSS = () => {}
export const staticUrl = path => path
export const interpolate = (fmt, args) =>
    args.reduce(
        (result, arg, index) =>
            result.replace(new RegExp(`%\\(${index + 1}\\)s|%s`), String(arg)),
        fmt
    )

export class AttachmentList {
    constructor(options) {
        this.options = options
    }

    setItems() {}

    getValue() {
        return []
    }

    destroy() {}
}

export const findTarget = (event, selector, el = {}) => {
    el.target = event.target.closest(selector)
    if (el.target) {
        event.stopPropagation()
        return true
    }
    return false
}

export const isSafeLinkHref = href => {
    if (typeof href !== "string") {
        return false
    }
    const trimmed = href.trim()
    if (!trimmed) {
        return false
    }
    if (trimmed.startsWith("#")) {
        return true
    }
    try {
        const url = new URL(trimmed, "http://localhost")
        return ["http:", "https:"].includes(url.protocol)
    } catch {
        return false
    }
}
