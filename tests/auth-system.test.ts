import assert from "node:assert";
import { test, describe } from "node:test";
import {
  isValidEmail,
  signIn,
  signUp,
  DEMO_PASSWORDS,
} from "../src/lib/firebase/auth-service";

describe("Traduccion — Authentication & Credential Verification System", () => {
  test("Email validator strictly validates email syntax", () => {
    assert.strictEqual(isValidEmail("translator@traduccion.studio"), true);
    assert.strictEqual(isValidEmail("john.doe+cat@sub.domain.org"), true);
    assert.strictEqual(isValidEmail("notanemail"), false);
    assert.strictEqual(isValidEmail("plainaddress"), false);
    assert.strictEqual(isValidEmail("@missingusername.com"), false);
    assert.strictEqual(isValidEmail("username@.com"), false);
  });

  test("Sign In rejects empty inputs and passwords shorter than 6 characters", async () => {
    await assert.rejects(
      async () => {
        await signIn("elena.rostova@traduccion.studio", "123");
      },
      { message: "Password must be at least 6 characters long." }
    );

    await assert.rejects(
      async () => {
        await signIn("invalid-email-string", "password123");
      },
      { message: /Invalid email format/ }
    );
  });

  test("Sign In rejects incorrect passwords on demo accounts", async () => {
    const demoEmail = "elena.rostova@traduccion.studio";

    // Attempt with incorrect password
    await assert.rejects(
      async () => {
        await signIn(demoEmail, "WrongPassword123!");
      },
      { message: /Incorrect password for demo user/ }
    );

    // Attempt with correct password
    const correctPassword = DEMO_PASSWORDS[demoEmail];
    const user = await signIn(demoEmail, correctPassword);
    assert.strictEqual(user.email, demoEmail);
    assert.strictEqual(user.role, "Lead Translator");
  });

  test("Sign In rejects unknown emails that have not been registered", async () => {
    await assert.rejects(
      async () => {
        await signIn("nonexistent.user.2099@example.com", "SecretPass123!");
      },
      { message: /No account found with this email address/ }
    );
  });

  test("Sign Up strictly registers, hashes credentials, and verifies authentication", async () => {
    const uniqueEmail = `test.translator.${Date.now()}@example.org`;
    const securePass = "MyStrongPass2026!";

    // Register account
    const registered = await signUp(
      "Isabella Gomez",
      uniqueEmail,
      securePass,
      "Hobbyist / Enthusiast",
      "https://example.com/avatar.jpg",
      ["en", "es", "fr"]
    );

    assert.strictEqual(registered.name, "Isabella Gomez");
    assert.strictEqual(registered.email, uniqueEmail);
    assert.strictEqual(registered.role, "Hobbyist / Enthusiast");

    // Attempting to sign in with WRONG password must fail
    await assert.rejects(
      async () => {
        await signIn(uniqueEmail, "IncorrectPassword999!");
      },
      { message: /Incorrect password/ }
    );

    // Attempting to sign in with CORRECT password must succeed
    const loggedIn = await signIn(uniqueEmail, securePass);
    assert.strictEqual(loggedIn.email, uniqueEmail);
    assert.strictEqual(loggedIn.name, "Isabella Gomez");

    // Attempting to register the duplicate email must fail
    await assert.rejects(
      async () => {
        await signUp(
          "Clone User",
          uniqueEmail,
          "AnotherPassword123!",
          "Student / Learner",
          "",
          ["en"]
        );
      },
      { message: /already exists/ }
    );
  });

  test("Strict multi-account data isolation prevents cross-account document leakage", () => {
    const {
      getUserDocsStorageKey,
      getStoredDocuments,
      saveStoredDocuments,
    } = require("../src/lib/storage/workspace-store");

    const accountAId = "usr_account_A_101";
    const accountBId = "usr_account_B_202";

    // Account A's storage key is distinct from Account B's storage key
    const keyA = getUserDocsStorageKey(accountAId);
    const keyB = getUserDocsStorageKey(accountBId);
    const guestKey = getUserDocsStorageKey(null);

    assert.notStrictEqual(keyA, keyB, "Account A and Account B must have distinct storage keys");
    assert.notStrictEqual(keyA, guestKey, "Account A and Guest must have distinct storage keys");
    assert.strictEqual(keyA, `traduccion_documents_${accountAId}_v1`);
    assert.strictEqual(keyB, `traduccion_documents_${accountBId}_v1`);

    // In a non-browser environment or fresh account, unauthenticated users get 0 private documents
    const guestDocs = getStoredDocuments(null);
    assert.strictEqual(guestDocs.length, 0, "Unauthenticated / guest users must not receive private user documents");
  });

  test("Custom uploaded profile avatar persists across auth profile re-hydration", () => {
    const {
      saveStoredProfileOverride,
      mergeUserProfileWithOverride,
    } = require("../src/lib/storage/workspace-store");

    const uid = "fb_uid_avatar_test";
    const uploadedDataUrl = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/";

    saveStoredProfileOverride({
      id: uid,
      name: "Custom Name",
      email: "user@example.com",
      role: "Senior Reviewer",
      avatarUrl: uploadedDataUrl,
      targetLanguages: ["en", "es"],
    });

    // Simulate Firebase onAuthStateChanged returning default photoURL/role on reload
    const rehydrated = mergeUserProfileWithOverride({
      id: uid,
      name: "user",
      email: "user@example.com",
      role: "Hobbyist / Enthusiast",
      avatarUrl: "https://example.com/default-avatar.jpg",
      targetLanguages: ["en", "es"],
    });

    assert.strictEqual(rehydrated.avatarUrl, uploadedDataUrl);
    assert.strictEqual(rehydrated.name, "Custom Name");
    assert.strictEqual(rehydrated.role, "Senior Reviewer");
  });
});
