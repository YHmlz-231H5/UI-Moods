// ============================================================================
// ui-moods · the plain-JavaScript entry — types
//
// The component types are the generated ones; the theme API sits on top of
// them, so a host that imports the package by its own name gets both.
// ============================================================================

export * from "./types/index";
export type { ThemeCatalogue, UMThemeApi } from "./themes/switcher";

/** The switcher's own API, when there is a document to change. */
export declare const UMTheme: UMThemeApi | null;

/** The attribute the mood is written to. */
export declare const themeAttribute: string;

/** Where the remembered mood is kept. */
export declare const themeStorageKey: string;

/** Put a mood on the document. A mood that does not exist is refused. */
export declare function setTheme(id: string): string | null;

/** The mood in force right now. */
export declare function getTheme(): string | null;

/** Every mood the library ships. */
export declare function listThemes(): Promise<ThemeCatalogue>;

/** Step to the next mood. */
export declare function cycleTheme(): Promise<string | null>;
