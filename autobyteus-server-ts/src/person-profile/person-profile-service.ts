import path from "node:path";
import { appConfigProvider } from "../config/app-config-provider.js";
import { userAvatarInput } from "../agent-package-definitions/domain/definition-avatar-address.js";
import { PersonProfileStore, type PersonProfile } from "./person-profile-store.js";

/** `<app data>/person-profile.json`. */
export const personProfileFilePath = (appDataDir: string): string => path.join(appDataDir, "person-profile.json");

/**
 * The person's own profile on this node (autobyteus-674): their picture, shown beside their messages ("You") on the
 * desktop and the phone. Per node; nothing else. Privacy: only its GraphQL resolver imports this module; agent
 * execution, memory, work journals and transcripts never do (tests/architecture/others/person-profile-boundaries.test.ts).
 */
export class PersonProfileService {
  constructor(private readonly store: PersonProfileStore) {}

  getProfile(): PersonProfile {
    return this.store.read();
  }

  /**
   * Sets or clears the picture. `null`, `''` (or nothing) clear it; a value is trimmed; a definition-avatar address is
   * never the person's picture and clears it (669's one input rule, `userAvatarInput`).
   */
  setAvatar(input: string | null | undefined): PersonProfile {
    const avatarUrl = userAvatarInput(input ?? null) ?? null;
    const profile: PersonProfile = { avatarUrl };
    this.store.write(profile);
    return profile;
  }
}

let instance: PersonProfileService | null = null;

export const getPersonProfileService = (): PersonProfileService => {
  instance ??= new PersonProfileService(new PersonProfileStore(() => personProfileFilePath(appConfigProvider.config.getAppDataDir())));
  return instance;
};
