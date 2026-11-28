import { describe, expect, it } from "vitest";
import { organizationFormSpecs } from "@/modules/organizations/form-specs";

describe("form sửa giáo hạt", () => {
  it("lấy tên giáo phận từ bản ghi đang sửa", () => {
    const form = organizationFormSpecs.find((spec) => spec.kind === "deaneries")!;
    const field = form.fields.find((item) => item.name === "dioceseId")!;
    expect(field.readOnlyOnEdit).toBe(true);
    expect(field.optionsForRow?.({ dioceseId: "diocese-1", dioceseName: "Phú Cường" }, "edit"))
      .toEqual([{ value: "diocese-1", label: "Phú Cường" }]);
    expect(field.optionsForRow?.({}, "create")).toBeUndefined();
  });
});
