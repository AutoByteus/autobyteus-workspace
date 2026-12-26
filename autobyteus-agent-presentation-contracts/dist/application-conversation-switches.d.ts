/**
 * What one Save or Reset of an application's agent or team did to the conversations already there (autobyteus-98). The
 * server answers it beside the configuration view and Configure says it. A conversation is one binding; one on which
 * nothing had to change is not counted.
 */
export type ApplicationConversationSwitches = Readonly<{
    /** On the saved runtime and model now: a live agent has started on it, a stopped one starts on it with its next message. */
    switched: number;
    /** Switch when their agent has finished. */
    waiting: number;
    /** Could not be switched, by reason (plain text); each is tried again with its next message. */
    notSwitched: ReadonlyArray<Readonly<{
        count: number;
        reason: string;
    }>>;
}>;
//# sourceMappingURL=application-conversation-switches.d.ts.map