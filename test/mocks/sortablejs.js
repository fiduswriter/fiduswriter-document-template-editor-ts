/**
 * SortableJS test double.
 *
 * It records the constructor arguments so that tests can assert on the
 * options the designer configures (handle, draggable, filter, …).
 */
export const instances = []

export default class Sortable {
    constructor(el, options = {}) {
        this.el = el
        this.options = options
        instances.push(this)
    }

    destroy() {}
}
