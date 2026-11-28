import type { ResourceKind } from "@/config/routes/routes";
import type { AuthUser } from "@/lib/auth/auth-store";
import type { RegistrationEntry } from "./registration-list-field";

export type Option = {
  value: string;
  label: string;
  group?: string;
  disabled?: boolean;
  disabledReason?: string;
  // Mục đã được gán sẵn (vd. vai trò tài khoản đã có): hiển thị đã tick, không đổi được và vẫn tính vào giới hạn chọn.
  assigned?: boolean;
  // Các dòng thông tin phụ hiển thị dưới nhãn (ví dụ vai trò, huynh trưởng, giáo xứ, giáo hạt của tài khoản).
  details?: string[];
  // Phân loại quyền để lọc trong danh sách tick quyền.
  taxonomy?: { module?: string; resource?: string; action?: string; scope?: string };
};

export type FieldType = "text" | "email" | "url" | "image" | "number" | "money" | "date" | "time" | "daymonth" | "datetime" | "textarea" | "select" | "multiselect" | "checkbox-list" | "radio" | "switch" | "registration-list" | "score-components" | "course-copy" | "account-leader-info" | "prerequisite-type";

export type FormFieldSpec = {
  name: string;
  label: string;
  type?: FieldType;
  required?: boolean;
  helper?: string;
  placeholder?: string;
  // Gợi ý trong ô tìm kiếm của ô chọn nhiều có tìm kiếm (mặc định "Tìm theo tên hoặc tài khoản", dành cho danh sách người nhận).
  searchPlaceholder?: string;
  // Nhãn của lựa chọn trống trong ô chọn một giá trị (mặc định "Chọn"), dùng khi bỏ trống là một lựa chọn có nghĩa.
  emptyOptionLabel?: string;
  min?: number;
  // Trường lập danh sách huynh trưởng bằng modal: courseField = trường chứa mã khóa, otherField = danh sách còn lại (không được trùng người).
  registrationList?: { mode: "standard" | "exception"; courseField: string; otherField: string; senderField?: string };
  options?: Option[];
  optionsEndpoint?: string;
  buildOptionsEndpoint?: (values: Record<string, unknown>, user?: AuthUser | null) => string | undefined;
  // Endpoint lấy lựa chọn phụ thuộc tài khoản (ví dụ chỉ loại khóa thuộc cấp quản lý của mình).
  optionsEndpointForUser?: (user: AuthUser | null) => string | undefined;
  // Nguồn lựa chọn thay thế khi tài khoản không đọc được endpoint chung (ví dụ tài khoản giáo xứ không có quyền đọc danh sách giáo hạt
  // nên lấy giáo hạt từ chính dòng giáo xứ của mình, kèm khóa giá trị / nhãn tương ứng). Trả về undefined thì dùng cấu hình của trường.
  optionSourceForUser?: (user: AuthUser | null) => { endpoint: string; optionValue: string; optionLabel: string } | undefined;
  optionValue?: string;
  optionLabel?: string;
  optionLabelFields?: string[];
  // Tự dựng nhãn từ cả dòng dữ liệu (ví dụ ghép loại đơn vị + tên + giáo hạt); ưu tiên hơn optionLabelFields.
  optionLabelBuilder?: (row: Record<string, unknown>) => string;
  // Các dòng thông tin phụ dưới nhãn của từng lựa chọn (thay cho dòng mã mặc định).
  optionDetailsBuilder?: (row: Record<string, unknown>) => string[];
  optionSearchParam?: string;
  // Server đã lọc kết quả theo từ khóa tìm (optionSearchParam), không lọc lại ở trình duyệt theo nhãn hiển thị.
  serverFiltered?: boolean;
  excludeOptionValues?: string[];
  excludeOptionValuesWhen?: (user: AuthUser | null) => string[];
  searchable?: boolean;
  // Trường chiếm trọn chiều ngang của nhóm (và nhóm chứa nó chiếm trọn hàng) để hiển thị đủ nội dung.
  wide?: boolean;
  // Số lựa chọn tối đa của danh sách tick (ví dụ một tài khoản tối đa 3 vai trò).
  maxSelect?: number;
  primaryFieldName?: string;
  primaryLabel?: string;
  createOnly?: boolean;
  editOnly?: boolean;
  // Chỉ hiện trường khi danh sách lựa chọn từ API có từ hai mục trở lên (ví dụ tư cách gửi của tài khoản nhiều role).
  hideWhenSingleOption?: boolean;
  visibleWhen?: (values: Record<string, unknown>, mode: ResourceFormMode, user?: AuthUser | null) => boolean;
  optionsForRow?: (row: Record<string, unknown>, mode: ResourceFormMode) => Option[] | undefined;
  requiredWhen?: (values: Record<string, unknown>, mode: ResourceFormMode) => boolean;
  readOnlyWhen?: (values: Record<string, unknown>, mode: ResourceFormMode, user?: AuthUser | null, row?: Record<string, unknown>) => boolean;
  // Dòng ghi chú luôn hiện dưới ô (ví dụ lý do ô đang bị khóa); trả về undefined thì không hiện.
  note?: (values: Record<string, unknown>, mode: ResourceFormMode) => string | undefined;
  readOnlyOnCreate?: boolean;
  // Giá trị mặc định tính từ các trường khác (chỉ khi tạo mới): hiển thị và gửi đi cho tới khi người dùng tự sửa trường này.
  // Trả về undefined nếu chưa tính được (ví dụ chưa chọn ngày bắt đầu).
  defaultFromValues?: (values: Record<string, unknown>) => unknown;
  // Kiểm tra giá trị của trường dựa trên các trường khác; trả về thông báo lỗi hoặc undefined nếu hợp lệ.
  validate?: (value: unknown, values: Record<string, unknown>) => string | undefined;
  // Nhãn hiển thị của giá trị hiện tại khi giá trị chưa có trong danh sách lựa chọn tải từ API (ví dụ tên khóa được truyền từ trang trước).
  currentLabel?: string;
  readOnlyOnEdit?: boolean;
  clearable?: boolean;
  // Nhãn ô đánh dấu xóa giá trị khi sửa (mặc định "Xóa giá trị khi lưu").
  clearLabel?: string;
  switchLabels?: [string, string];
  // Gợi ý động lấy từ API theo giá trị các trường khác (ví dụ điểm đạt tối đa theo loại khóa).
  dynamicHelper?: {
    buildEndpoint?: (values: Record<string, unknown>) => string | undefined;
    format?: (data: unknown, values: Record<string, unknown>) => { text: string; invalid?: boolean } | undefined;
    // Gợi ý tính ngay trên trình duyệt từ giá trị các trường khác (không gọi API).
    compute?: (values: Record<string, unknown>) => { text: string; invalid?: boolean } | undefined;
  };
  section?: string;
  // Nhóm chứa trường này chiếm trọn hàng nhưng chỉ chia 2 cột đều (tránh 3 cột làm hẹp ô có nhãn dài).
  twoColumnSection?: boolean;
};

export type ResourceFormMode = "create" | "edit";

export type ResourceFormSpec = {
  kind: ResourceKind;
  moduleName?: string;
  actionType?: "create" | "edit" | "score" | "matrix" | "revoke";
  title?: string;
  createTitle?: string;
  editTitle?: string;
  description?: string;
  endpoint?: string;
  buildEndpoint?: (values: Record<string, unknown>, id?: string) => string;
  superAdminOnly?: boolean;
  getInitialValues?: (user: AuthUser | null) => Record<string, unknown>;
  // Giá trị không gắn với trường nhìn thấy nhưng vẫn được gửi đi (ví dụ id ảnh vừa tải lên).
  extraValueNames?: string[];
  method?: "POST" | "PUT" | "PATCH";
  submitLabel?: string;
  fields: FormFieldSpec[];
  mapSubmit?: (values: Record<string, unknown>, mode: ResourceFormMode, user?: AuthUser | null, row?: Record<string, unknown>) => Record<string, unknown>;
  // Form quản trị viên nhập dữ liệu cá nhân của người khác: bắt buộc tích xác nhận người đó đã được thông báo và đồng ý (không tích sẵn).
  // Khi gửi sẽ kèm subjectConsentConfirmed = true để BE ghi bằng chứng.
  consentAttestation?: boolean;
  // Form đăng ký: hồ sơ ngoài đợt của khóa phải được xác nhận kèm lí do riêng trước khi gửi.
  offTarget?: {
    collect: (values: Record<string, unknown>) => RegistrationEntry[];
    apply: (values: Record<string, unknown>, reasons: Record<string, string>) => Record<string, unknown>;
  };
};

export function enumOptions(values: string[]): Option[] {
  return values.map((value) => ({ value, label: value }));
}

const unitTypeLabels: Record<string, string> = {
  DIOCESE: "Giáo phận",
  DEANERY: "Giáo hạt",
  PARISH: "Giáo xứ",
};

export function unitTypeSelectOptions(values: string[]): Option[] {
  return values.map((value) => ({ value, label: unitTypeLabels[value] ?? value }));
}

// Điền giá trị mặc định cho các trường chưa được người dùng sửa (key không có trong `touched`).
// Trường đã sửa, kể cả xóa trắng, giữ nguyên để người dùng không bị ghi đè khi đổi trường nguồn.
export function applyDefaultsFromValues(fields: FormFieldSpec[], current: Record<string, unknown>, touched: Record<string, unknown>) {
  let result = current;
  for (const field of fields) {
    if (!field.defaultFromValues || field.name in touched) continue;
    const derived = field.defaultFromValues(current);
    if (derived === undefined) continue;
    if (result === current) result = { ...current };
    result[field.name] = derived;
  }
  return result;
}

export function compactPayload(values: Record<string, unknown>) {
  const payload: Record<string, unknown> = {};
  const clearFields: string[] = [];

  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) continue;
    if (value === null || value === "") continue;
    if (Array.isArray(value) && value.length === 0) continue;
    if (typeof value === "string" && value.trim() === "__CLEAR__") {
      clearFields.push(key);
      continue;
    }
    payload[key] = normalizeValue(key, value);
  }

  if (clearFields.length) payload.clearFields = clearFields;
  return payload;
}

function normalizeValue(key: string, value: unknown) {
  if (typeof value === "string" && key.endsWith("At") && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value) && !/[zZ]|[+-]\d{2}:\d{2}$/.test(value)) {
    return `${value}:00+07:00`;
  }
  return value;
}
