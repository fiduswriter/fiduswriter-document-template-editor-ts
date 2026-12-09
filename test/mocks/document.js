export class ContributorsPartView {}
export class TagsPartView {}
export const CSL = {}

/** Minimal stand-in for the document schema. */
export const docSchema = {
    nodeFromJSON: value => value,
    spec: {nodes: {}, marks: {}}
}

/** The mock keeps the value untouched. */
export const toFullJSON = value => value
export const toMiniJSON = value => value

export const randomHeadingId = () => "mock-heading-id"

export const CATS = {
    listing: {"en-US": "Listing"},
    example: {"en-US": "Example"},
    snippet: {"en-US": "Snippet"},
    tutorial: {"en-US": "Tutorial"},
    exercise: {"en-US": "Exercise"},
    exercise_solution: {"en-US": "Exercise solution"}
}

export const LANGUAGES = [
    ["en-US", "English"],
    ["de-DE", "Deutsch"]
]

export const PAPER_SIZES = [
    ["A4", "A4"],
    ["Letter", "Letter"]
]
