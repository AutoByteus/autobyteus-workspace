import { z } from "zod";
export declare const USER_ACTIONS: readonly ["answer_questions", "review", "other"];
declare const question: z.ZodPipe<z.ZodObject<{
    text: z.ZodString;
    choices: z.ZodPipe<z.ZodTransform<unknown, unknown>, z.ZodOptional<z.ZodArray<z.ZodString>>>;
    recommended: z.ZodPipe<z.ZodTransform<unknown, unknown>, z.ZodOptional<z.ZodString>>;
    multiple: z.ZodOptional<z.ZodBoolean>;
    optional: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>, z.ZodTransform<{
    recommended?: string | undefined;
    choices?: string[] | undefined;
    text: string;
    multiple?: boolean | undefined;
    optional?: boolean | undefined;
}, {
    text: string;
    choices?: string[] | undefined;
    recommended?: string | undefined;
    multiple?: boolean | undefined;
    optional?: boolean | undefined;
}>>;
declare const request: z.ZodDiscriminatedUnion<[z.ZodObject<{
    action: z.ZodLiteral<"answer_questions">;
    questions: z.ZodArray<z.ZodPipe<z.ZodObject<{
        text: z.ZodString;
        choices: z.ZodPipe<z.ZodTransform<unknown, unknown>, z.ZodOptional<z.ZodArray<z.ZodString>>>;
        recommended: z.ZodPipe<z.ZodTransform<unknown, unknown>, z.ZodOptional<z.ZodString>>;
        multiple: z.ZodOptional<z.ZodBoolean>;
        optional: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>, z.ZodTransform<{
        recommended?: string | undefined;
        choices?: string[] | undefined;
        text: string;
        multiple?: boolean | undefined;
        optional?: boolean | undefined;
    }, {
        text: string;
        choices?: string[] | undefined;
        recommended?: string | undefined;
        multiple?: boolean | undefined;
        optional?: boolean | undefined;
    }>>>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"review">;
    description: z.ZodPipe<z.ZodTransform<unknown, unknown>, z.ZodOptional<z.ZodString>>;
    links: z.ZodOptional<z.ZodArray<z.ZodString>>;
    reference_files: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodLiteral<"other">;
    action_name: z.ZodString;
    description: z.ZodPipe<z.ZodTransform<unknown, unknown>, z.ZodOptional<z.ZodString>>;
    computer_id: z.ZodOptional<z.ZodString>;
}, z.core.$strict>], "action">;
export type UserActionRequest = z.infer<typeof request>;
export type UserActionQuestion = z.infer<typeof question>;
/** The tool, its stored open request and the chat all read the same arguments. */
export declare function parseUserActionRequest(raw: unknown): UserActionRequest;
export {};
//# sourceMappingURL=user-action-request.d.ts.map