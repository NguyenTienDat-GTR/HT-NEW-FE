import { describe, expect, it } from "vitest";
import { canManageParishParent, organizationFormSpecs } from "@/modules/organizations/form-specs";

describe("đổi giáo xứ cha của giáo họ / giáo điểm", () => {
  it("chỉ quyền sửa cấp giáo phận / giáo hạt mới đổi được", () => {
    const user = (roles: string[], permissions: string[]) => ({ username: "admin", roles, permissions });
    expect(canManageParishParent(user(["ADMIN_DIOCESE"], ["organization.parish.update.diocese"]))).toBe(true);
    expect(canManageParishParent(user(["ADMIN_DEANERY"], ["organization.parish.update.deanery"]))).toBe(true);
    expect(canManageParishParent(user(["ADMIN_PARISH"], ["organization.parish.update.parish"]))).toBe(false);
    expect(canManageParishParent(user(["SUPER_ADMIN"], ["organization.parish.update.all"]))).toBe(false);
    expect(canManageParishParent(undefined)).toBe(false);
  });
});

describe("form sửa giáo họ / giáo điểm", () => {
  const form = organizationFormSpecs.find((spec) => spec.kind === "parishes")!;
  const editor = { username: "admin", roles: ["ADMIN_DIOCESE"], permissions: ["organization.parish.update.diocese"] };
  const row = { unitType: "GIAO_HO", parentParishId: "old-parent" };

  it("cho đổi giáo xứ cha và gửi mã mới", () => {
    const field = form.fields.find((item) => item.name === "parentParishId")!;
    expect(field.visibleWhen?.({ unitType: "GIAO_HO" }, "edit", editor)).toBe(true);
    expect(field.readOnlyWhen?.({}, "edit", editor, row)).toBe(false);
    expect(form.mapSubmit?.({ unitType: "GIAO_HO", parentParishId: "new-parent" }, "edit", editor, row)).toMatchObject({ parentParishId: "new-parent" });
  });

  it("chỉ nâng thành giáo xứ và bỏ giáo xứ cha", () => {
    const field = form.fields.find((item) => item.name === "unitType")!;
    expect(field.optionsForRow?.(row, "edit")?.map((option) => option.value)).toEqual(["PARISH", "GIAO_HO"]);
    expect(field.optionsForRow?.({ unitType: "PARISH" }, "edit")?.map((option) => option.value)).toEqual(["PARISH"]);
    expect(form.mapSubmit?.({ unitType: "PARISH", parentParishId: "" }, "edit", editor, row)).toMatchObject({ unitType: "PARISH" });
  });
});
