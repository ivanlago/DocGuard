import { expect, it } from "vitest";
import {
  can, canBeAlertResponsible, canChangeMemberRole, canRemoveMember, rolesWith,
  type MemberRole, type PermissionAction,
} from "./permissions";

const expected: Record<MemberRole, PermissionAction[]> = {
  owner: ["read", "write-content", "settings", "team", "billing", "organization-owner"],
  admin: ["read", "write-content", "settings", "team"],
  editor: ["read", "write-content"],
  viewer: ["read"],
  manager: [],
  external: [],
};
const actions: PermissionAction[] = [
  "read", "write-content", "settings", "team", "billing", "organization-owner",
];

it("matriz de permissões por papel", () => {
  for (const [role, allowed] of Object.entries(expected)) {
    for (const action of actions) {
      expect(can(role as MemberRole, action), `${role} / ${action}`)
        .toBe(allowed.includes(action));
    }
  }
  expect(rolesWith("billing")).toEqual(["owner"]);
  expect(rolesWith("team")).toEqual(["owner", "admin"]);
});

it("cobrança e propriedade são só do owner", () => {
  expect(can("admin", "billing")).toBe(false);
  expect(can("admin", "organization-owner")).toBe(false);
  expect(can("editor", "settings")).toBe(false);
  expect(can("viewer", "write-content")).toBe(false);
});

it("editor pode ser responsável por alertas; viewer, manager e external não", () => {
  expect(canBeAlertResponsible("owner")).toBe(true);
  expect(canBeAlertResponsible("admin")).toBe(true);
  expect(canBeAlertResponsible("editor")).toBe(true);
  expect(canBeAlertResponsible("viewer")).toBe(false);
  expect(canBeAlertResponsible("manager")).toBe(false);
  expect(canBeAlertResponsible("external")).toBe(false);
});

it("admin não mexe no owner nem promove alguém a owner", () => {
  expect(canChangeMemberRole("admin", "owner", "admin")).toBe(false);
  expect(canChangeMemberRole("admin", "editor", "owner")).toBe(false);
  expect(canChangeMemberRole("owner", "editor", "owner")).toBe(false);
  expect(canChangeMemberRole("admin", "editor", "viewer")).toBe(true);
  expect(canChangeMemberRole("admin", "viewer", "admin")).toBe(true);
  expect(canChangeMemberRole("editor", "viewer", "editor")).toBe(false);
  expect(canChangeMemberRole("owner", "admin", "viewer")).toBe(true);
  expect(canChangeMemberRole("owner", "viewer", "manager")).toBe(false);
  expect(canRemoveMember("admin", "owner")).toBe(false);
  expect(canRemoveMember("admin", "editor")).toBe(true);
  expect(canRemoveMember("viewer", "editor")).toBe(false);
});
