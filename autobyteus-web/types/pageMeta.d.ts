declare module '#app' {
  interface PageMeta {
    /**
     * autobyteus-732 (SR-009): `false` hides the AutoByteus navigation (left panel, drawer and strip) on this page, as
     * Full screen does. The page still renders in the default layout, so the kept application pages there stay alive.
     */
    hostNavigation?: boolean;
  }
}

export {};
