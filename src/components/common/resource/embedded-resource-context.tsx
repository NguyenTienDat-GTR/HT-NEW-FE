"use client";

import { createContext, useContext } from "react";

// Danh sách tài nguyên nhúng trong một trang khác (ví dụ tab của khóa huấn luyện):
// bộ lọc cố định, liên kết hành động giữ nguyên trang chứa và quay về đúng tab.
export type EmbeddedResource = {
  // Đường dẫn trang chứa, ví dụ /training/courses/ABC.
  basePath: string;
  tab: string;
  fixedFilters: Record<string, string>;
  // Từ khóa tìm kiếm chung của trang chứa (dùng chung cho mọi tab).
  search?: string;
  // Khóa có đang trong thời gian diễn ra không (false thì tab chấm điểm không cho nhập điểm).
  scoringOpen?: boolean;
  scoringHint?: string;
  // Khóa đang bị khóa chỉnh sửa điểm bởi admin.
  scoreLocked?: boolean;
  // Khóa đã kết thúc: không sửa được điểm lẫn ghi chú.
  courseFinished?: boolean;
  // Khóa đã diễn ra (tới ngày bắt đầu hoặc đã kết thúc): đóng đăng ký, không sao chép / nhập Excel thêm vào danh sách tham dự.
  courseStarted?: boolean;
  // Khóa đã bị vô hiệu hóa: chỉ xem, mọi thao tác trong khóa bị chặn (BE cũng chặn).
  courseDisabled?: boolean;
  // Tài khoản có quyền duyệt / chấm điểm đúng cấp quản lý của khóa này không (false: ẩn nút duyệt, từ chối, xóa, nhập điểm).
  // Khác courseDisabled: người gửi đăng ký vẫn thu hồi được hồ sơ của mình. Bỏ trống nghĩa là được.
  canApproveCourse?: boolean;
  canScoreCourse?: boolean;
  // Tài khoản gửi đăng ký được cho khóa này (false: ẩn nút gửi đăng ký ở tab đăng ký tham dự).
  canRegisterCourse?: boolean;
  // Khóa quá khứ: có nút import danh sách tham dự từ Excel, duyệt chứng nhận phải chọn ngày duyệt.
  coursePast?: boolean;
  // Chỉ đơn vị sở hữu khóa được chọn các cột điểm và kết quả trong hộp thoại xuất Excel.
  viewerOwnsCourse?: boolean;
  // Tên khóa đang xem (để form mở từ tab hiện tên khóa thay vì mã).
  courseName?: string;
};

const EmbeddedResourceContext = createContext<EmbeddedResource | null>(null);

export const EmbeddedResourceProvider = EmbeddedResourceContext.Provider;

export function useEmbeddedResource() {
  return useContext(EmbeddedResourceContext);
}

export function embeddedTabHref(embedded: EmbeddedResource) {
  return `${embedded.basePath}?tab=${encodeURIComponent(embedded.tab)}`;
}

// Gắn tham số hành động vào đường dẫn: đường dẫn danh sách thường hoặc tab nhúng.
export function resourceActionHref(path: string, embedded: EmbeddedResource | null, params: Record<string, string>) {
  const query = new URLSearchParams(params).toString();
  if (embedded) return `${embeddedTabHref(embedded)}&${query}`;
  return `${path}?${query}`;
}

// Trang con (form tạo/chấm điểm) cần biết quay lại đâu sau khi lưu.
export function withReturnTo(path: string, embedded: EmbeddedResource | null, extra: Record<string, string> = {}) {
  if (!embedded) return path;
  const params = new URLSearchParams({ ...extra, returnTo: embeddedTabHref(embedded) });
  return `${path}${path.includes("?") ? "&" : "?"}${params.toString()}`;
}
