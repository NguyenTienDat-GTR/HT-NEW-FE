import { compactPayload, type ResourceFormSpec } from "@/components/form/resource-form/types";
import { withFilters } from "@/lib/api/filters";
import { hasPermission, hasPermissionPrefix, isSuperAdmin } from "@/lib/auth/permissions";
import type { AuthUser } from "@/lib/auth/auth-store";

const canChangeParishDeanery = (user?: AuthUser | null) =>
  (hasPermission(user, "organization.parish.update.all") || hasPermission(user, "organization.parish.update.diocese")) &&
  hasPermissionPrefix(user, "organization.deanery.read.");
export const canManageParishParent = (user?: AuthUser | null) =>
  !isSuperAdmin(user) && ["all", "diocese", "deanery"].some((scope) => hasPermission(user, `organization.parish.update.${scope}`));

export const organizationFormSpecs: ResourceFormSpec[] = [
  {
    kind: "dioceses",
    consentAttestation: true,
    createTitle: "Thêm giáo phận",
    editTitle: "Chỉnh sửa giáo phận",
    description: "Thông tin giáo phận, liên đoàn và liên hệ chính thức.",
    fields: [
      { name: "name", label: "Tên giáo phận", required: true, section: "Thông tin cơ bản" },
      { name: "unionName", label: "Tên liên đoàn", required: true, section: "Thông tin cơ bản" },
      { name: "chaplain", label: "Cha tuyên úy", section: "Thông tin cơ bản" },
      { name: "phoneNumber", label: "Số điện thoại", section: "Thông tin liên hệ" },
      { name: "email", label: "Email", type: "email", section: "Thông tin liên hệ" },
      { name: "patronSaintDay", label: "Ngày bổn mạng", type: "daymonth", helper: "Chỉ gồm ngày và tháng, không có năm.", section: "Mốc thời gian" },
      { name: "establishmentDate", label: "Ngày thành lập", type: "date", section: "Mốc thời gian" },
    ],
    mapSubmit: compactPayload,
  },
  {
    kind: "deaneries",
    consentAttestation: true,
    createTitle: "Thêm giáo hạt",
    editTitle: "Chỉnh sửa giáo hạt",
    description: "Giáo hạt thuộc giáo phận và thông tin liên hệ.",
    fields: [
      { name: "name", label: "Tên giáo hạt", required: true, section: "Thông tin cơ bản" },
      { name: "associationName", label: "Tên hiệp đoàn", helper: "Không bắt buộc - bỏ trống nếu giáo hạt chưa thành lập hiệp đoàn.", section: "Thông tin cơ bản" },
      {
        name: "dioceseId",
        label: "Giáo phận",
        type: "select",
        required: true,
        optionsEndpoint: "/dioceses",
        optionValue: "id",
        optionLabel: "name",
        optionsForRow: (row, mode) =>
          mode === "edit" && row.dioceseId
            ? [{ value: String(row.dioceseId), label: String(row.dioceseName || "Giáo phận") }]
            : undefined,
        readOnlyOnCreate: true,
        readOnlyOnEdit: true,
        section: "Phạm vi",
      },
      { name: "chaplain", label: "Cha tuyên úy", section: "Thông tin cơ bản" },
      { name: "phoneNumber", label: "Số điện thoại", section: "Thông tin liên hệ" },
      { name: "email", label: "Email", type: "email", section: "Thông tin liên hệ" },
      { name: "patronSaintDay", label: "Ngày bổn mạng", type: "daymonth", helper: "Chỉ gồm ngày và tháng, không có năm.", section: "Mốc thời gian" },
      { name: "establishmentDate", label: "Ngày thành lập", type: "date", section: "Mốc thời gian" },
    ],
    getInitialValues: (user) => (user?.dioceseId ? { dioceseId: user.dioceseId } : {}),
    mapSubmit: compactPayload,
  },
  {
    kind: "parishes",
    consentAttestation: true,
    createTitle: "Thêm giáo xứ / giáo họ / giáo điểm",
    editTitle: "Chỉnh sửa giáo xứ / giáo họ / giáo điểm",
    description: "Đơn vị cơ sở (giáo xứ, giáo họ hoặc giáo điểm), xứ đoàn và giáo hạt trực thuộc.",
    getInitialValues: () => ({ unitType: "PARISH" }),
    fields: [
      {
        name: "unitType",
        label: "Loại đơn vị",
        type: "select",
        required: true,
        options: [
          { value: "PARISH", label: "Giáo xứ" },
          { value: "GIAO_HO", label: "Giáo họ" },
          { value: "GIAO_DIEM", label: "Giáo điểm" },
        ],
        optionsForRow: (row, mode) => {
          if (mode !== "edit") return undefined;
          const originalType = String(row.unitType ?? "PARISH");
          const options = [
            { value: "PARISH", label: "Giáo xứ" },
            { value: "GIAO_HO", label: "Giáo họ" },
            { value: "GIAO_DIEM", label: "Giáo điểm" },
          ];
          return options.filter((option) => option.value === "PARISH" || option.value === originalType);
        },
        readOnlyWhen: (_values, mode, user, row) => mode === "edit" && (row?.unitType === "PARISH" || !canManageParishParent(user)),
        helper: "Giáo họ / giáo điểm thuộc một giáo xứ và có admin riêng; admin giáo xứ cha không quản lý giáo họ / giáo điểm của mình.",
        section: "Thông tin cơ bản",
      },
      { name: "name", label: "Tên đơn vị", required: true, section: "Thông tin cơ bản" },
      { name: "chapterName", label: "Tên xứ đoàn", helper: "Không bắt buộc - bỏ trống nếu đơn vị chưa thành lập xứ đoàn.", section: "Thông tin cơ bản" },
      {
        name: "deaneryId",
        label: "Giáo hạt",
        type: "select",
        required: true,
        optionsEndpoint: "/deaneries",
        optionSourceForUser: (user) =>
          hasPermissionPrefix(user, "organization.deanery.read.") ? undefined : { endpoint: "/parishes", optionValue: "deaneryId", optionLabel: "deaneryName" },
        optionValue: "id",
        optionLabel: "name",
        readOnlyWhen: (_values, mode, user) => mode === "edit" && !canChangeParishDeanery(user),
        section: "Phạm vi",
      },
      {
        name: "parentParishId",
        label: "Thuộc giáo xứ",
        type: "select",
        optionValue: "id",
        optionLabel: "name",
        visibleWhen: (values) => values.unitType === "GIAO_HO" || values.unitType === "GIAO_DIEM",
        requiredWhen: (values) => values.unitType === "GIAO_HO" || values.unitType === "GIAO_DIEM",
        readOnlyWhen: (_values, mode, user) => mode === "edit" && !canManageParishParent(user),
        buildOptionsEndpoint: (values) =>
          values.deaneryId ? withFilters("/parishes", { "deanery.id": values.deaneryId, unitType: "PARISH" }) : undefined,
        helper: "Chọn giáo hạt trước, rồi chọn giáo xứ cha trong giáo hạt đó.",
        section: "Phạm vi",
      },
      { name: "chaplain", label: "Cha tuyên úy", section: "Thông tin cơ bản" },
      { name: "phoneNumber", label: "Số điện thoại", section: "Thông tin liên hệ" },
      { name: "email", label: "Email", type: "email", section: "Thông tin liên hệ" },
      { name: "patronSaintDay", label: "Ngày bổn mạng", type: "daymonth", helper: "Chỉ gồm ngày và tháng, không có năm.", section: "Mốc thời gian" },
      { name: "establishmentDate", label: "Ngày thành lập", type: "date", section: "Mốc thời gian" },
    ],
    mapSubmit: (values, mode, user, row) => {
      const payload = compactPayload(values);
      if (mode === "edit") {
        if (!canChangeParishDeanery(user)) delete payload.deaneryId;
        if (row?.unitType === "PARISH" || !canManageParishParent(user) || payload.unitType !== "PARISH") delete payload.unitType;
        if (!canManageParishParent(user) || payload.unitType === "PARISH" || payload.parentParishId === row?.parentParishId) delete payload.parentParishId;
      } else if (payload.unitType === "PARISH") {
        delete payload.parentParishId;
      }
      return payload;
    },
  },
];

// Ô chọn cấp độ lấy từ danh mục cấp độ (quản lý ở Hệ thống > Cấp độ).
export const leaderLevelSelect = {
  optionsEndpoint: "/leader-levels/options",
  optionValue: "levelCode",
  optionLabel: "levelName",
} as const;
