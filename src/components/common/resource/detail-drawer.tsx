"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { apiFetch, getApiErrorMessage } from "@/lib/api/client";
import type { RouteConfig } from "@/config/routes/routes";
import { useEmbeddedResource } from "./embedded-resource-context";
import { UnitDetail } from "@/modules/organizations/components/unit-detail";
import { CertificateDetailDrawer } from "@/modules/certificates/components/certificate-detail-drawer";
import { ResourceCell } from "./resource-format";
import { rankHistorySentence, yearFromDate, type RankHistoryRow } from "@/modules/leaders/components/leader-detail-utils";
import type { DetailSection } from "./detail-section-types";
import { DETAIL_SECTIONS_BY_KIND, ComponentScoreList } from "./detail-kind-sections";
import { AUDIT_KEYS, detailLabel, shouldRenderKey } from "./detail-field-rules";

const FULL_WIDTH_KEYS = new Set(["description", "reason", "conditions", "approvalReason", "exceptionApprovalReason"]);
const ORG_PRIMARY_KEYS = ["name", "patronSaintDay", "establishmentDate"];
const LEADER_PRIMARY_KEYS = [
  "imageUrl",
  "holyName",
  "fullName",
  "firstName",
  "lastName",
  "birthDate",
  "gender",
  "leaderLevel",
  "deaneryName",
  "parishName",
  "email",
  "phoneNumber",
];

// Hồ sơ tham dự: ẩn mã định danh (UUID), các trường trùng nghĩa và thông tin đã có ở phần thông tin khóa.
const PARTICIPATION_HIDDEN_KEYS = new Set([
  "id",
  "leaderId",
  "courseCode",
  "courseTypeCode",
  "parishId",
  "deaneryId",
  "managementUnitType",
  // result trùng "Kết quả" (passed); status là cờ hoạt động của bản ghi, trùng ý nghĩa với trạng thái tham dự/duyệt.
  "result",
  "status",
]);
const PARTICIPATION_EMBEDDED_HIDDEN_KEYS = new Set(["courseName", "passingScore"]);
const PARTICIPATION_PRIMARY_KEYS = [
  "leaderFullName",
  "parishName",
  "deaneryName",
  "registrationDate",
  "participationStatus",
  "approvalStatus",
  "eligible",
  "exceptionReason",
  "offTargetReason",
  "crossDeaneryReason",
  "registrationNote",
  "review",
  "componentScores",
  "totalScore",
  "passed",
];
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function DetailDrawer({ id, onClose, route }: { id?: string | null; onClose: () => void; route: RouteConfig }) {
  // Chứng nhận có drawer riêng: nhóm thông tin tiếng Việt, ảnh xem trước và chế độ mở rộng.
  if (route.kind === "certificates") return <CertificateDetailDrawer endpoint={route.endpoint ?? "/certificates"} id={id} onClose={onClose} />;
  return <GenericDetailDrawer id={id} onClose={onClose} route={route} />;
}

function GenericDetailDrawer({ id, onClose, route }: { id?: string | null; onClose: () => void; route: RouteConfig }) {
  const query = useQuery({
    queryKey: ["resource-detail", route.endpoint, id],
    enabled: Boolean(id && route.endpoint),
    queryFn: () => apiFetch<Record<string, unknown>>(`${route.endpoint}/${encodeURIComponent(String(id))}`),
  });
  const embedded = useEmbeddedResource();
  const row = query.data;
  // Giáo phận / giáo hạt / giáo xứ: drawer rộng hơn để chứa ban điều hành của đơn vị.
  const isUnitKind = route.kind === "dioceses" || route.kind === "deaneries" || route.kind === "parishes";
  const isParticipation = route.kind === "participations";
  const drawerWidth = isParticipation ? "max-w-[960px]" : isUnitKind ? "max-w-[820px]" : "max-w-[600px]";
  const kindSections = DETAIL_SECTIONS_BY_KIND[route.kind];
  const keys = row ? detailKeys(route, row, Boolean(embedded)) : route.columns;
  const rankHistoryQuery = useQuery({
    queryKey: ["leader-rank-history", id],
    enabled: Boolean(id && route.kind === "leaders"),
    queryFn: () => apiFetch<RankHistoryRow[]>(`${route.endpoint}/${encodeURIComponent(String(id))}/rank-history`),
  });

  return (
    <Dialog.Root open={Boolean(id)} onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-slate-900/45 backdrop-blur-[4px]" />
        <Dialog.Content className={`fixed bottom-0 right-0 top-0 z-50 flex w-full ${drawerWidth} flex-col border-l border-border bg-white shadow-[var(--shadow-elevated)] focus:outline-none`}>
          <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-3.5">
            <div>
              <Dialog.Title className="text-base font-semibold leading-6 text-foreground">{route.title}</Dialog.Title>
              <Dialog.Description className="mt-0.5 text-[13px] leading-5 text-muted">
                {route.kind === "participations"
                  ? "Chi tiết hồ sơ tham dự"
                  : route.kind === "course-types"
                    ? typeof row?.typeName === "string" ? row.typeName : "Chi tiết loại khóa"
                  : route.kind === "positions"
                    ? typeof row?.positionName === "string" ? row.positionName : "Chi tiết chức vụ"
                    : route.kind === "executive-board"
                    ? "Chi tiết phân công ban điều hành"
                    : `Chi tiết ${route.title.toLowerCase()}`}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <Button aria-label="Đóng" size="icon" variant="ghost">
                <X size={20} />
              </Button>
            </Dialog.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50 p-4">
            {query.isLoading ? <div className="h-40 rounded-xl border border-border bg-white motion-safe:animate-pulse" /> : null}
            {query.isError ? <div className="rounded-lg border border-danger/30 bg-danger/5 p-3 text-sm text-danger">{getApiErrorMessage(query.error)}</div> : null}
            {row && kindSections ? <SectionedDetail row={row} sections={kindSections} twoColumns={isParticipation} /> : null}
            {row && (route.kind === "dioceses" || route.kind === "deaneries" || route.kind === "parishes") ? <UnitDetail id={String(id)} kind={route.kind} row={row} /> : null}
            {row && !isUnitKind && !kindSections ? (
              <div className="space-y-3">
                <dl className="grid auto-rows-min grid-cols-1 gap-x-6 gap-y-3.5 rounded-xl border border-border bg-white p-4 shadow-sm sm:grid-cols-2">
                  {keys.map((key) => (
                    <div className={detailItemClass(key)} key={key}>
                      <dt className="text-xs font-medium text-muted">{detailLabel(route, key)}</dt>
                      <dd className="mt-0.5 break-words text-sm leading-5 text-foreground">
                        {route.kind === "participations" && key === "componentScores" ? (
                          <ComponentScoreList scores={row[key]} />
                        ) : route.kind === "participations" && typeof row[key] === "string" && row[key] === "SYSTEM_AUTO_APPROVAL" ? (
                          "Hệ thống tự duyệt"
                        ) : (
                          <ResourceCell column={key} displayMode="detail" row={row} value={row[key]} />
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
                {route.kind === "leaders" ? (
                  <LeaderRankHistory
                    error={rankHistoryQuery.isError ? getApiErrorMessage(rankHistoryQuery.error) : undefined}
                    histories={rankHistoryQuery.data}
                    loading={rankHistoryQuery.isLoading}
                  />
                ) : null}
              </div>
            ) : null}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function SectionedDetail({ row, sections, twoColumns }: {
  row: Record<string, unknown>;
  sections: (DetailSection | DetailSection[])[];
  twoColumns: boolean;
}) {
  const embedded = Boolean(useEmbeddedResource());
  const cards = sections.map((section) => Array.isArray(section)
    ? section.map(renderSection).filter((card) => card !== null)
    : renderSection(section));
  return (
    <div className={`grid grid-cols-1 items-start gap-3${twoColumns ? " md:grid-cols-2 md:[&>:last-child:nth-child(odd)]:col-span-full" : ""}`}>
      {cards.map((item, index) => {
        if (!Array.isArray(item) || item.length < 2 || !cards[index - 1]) return item;
        return <div className="grid min-w-0 gap-3" key={item[0].key}>{item}</div>;
      })}
    </div>
  );

  function renderSection(section: DetailSection) {
    if (section.visible && !section.visible(row)) return null;
    const fields = section.fields.filter((field) => field.visible?.(row, embedded) ?? true).map((field) => ({
      ...field,
      fieldValue: field.value ? field.value(row) : row[field.key],
    }));
    const hasData = fields.some(({ fieldValue }) => {
      if (typeof fieldValue === "string") return fieldValue.trim() !== "";
      if (Array.isArray(fieldValue)) return fieldValue.length > 0;
      return fieldValue != null;
    });
    if (twoColumns && !hasData && !fields.some(({ key }) => key === "totalScore" && row.scoreHidden === true)) {
      return null;
    }
    return (
      <section className="rounded-xl border border-border bg-white p-4 shadow-sm" key={section.title}>
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <span aria-hidden className="h-3.5 w-1 rounded-full bg-primary" />
          {section.title}
        </h2>
        <dl className="mt-2.5 grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2">
          {fields.map(({ key, label, wide, fieldValue: value, render }) => {
            const empty = !render && (value === null || value === undefined || value === "");
            return (
              <div className={wide ? "sm:col-span-2" : undefined} key={key}>
                <dt className="text-xs font-medium text-muted">{label}</dt>
                <dd className="mt-0.5 break-words text-sm leading-5 text-foreground">
                  {render ? render(row) : empty ? <span className="text-muted">—</span> : <ResourceCell column={key} displayMode="detail" row={row} value={value} />}
                </dd>
              </div>
            );
          })}
        </dl>
      </section>
    );
  }
}

function detailKeys(route: RouteConfig, row: Record<string, unknown>, embedded: boolean) {
  if (route.kind === "participations") {
    const hidden = (key: string) =>
      PARTICIPATION_HIDDEN_KEYS.has(key) ||
      (embedded && PARTICIPATION_EMBEDDED_HIDDEN_KEYS.has(key)) ||
      (typeof row[key] === "string" && UUID_PATTERN.test(row[key] as string)) ||
      row[key] === undefined;
    const ordered = prioritizeAndSendTail(Object.keys(row), PARTICIPATION_PRIMARY_KEYS, ["createdAt", "createdBy", "updatedAt", "updatedBy"]);
    return ordered.filter((key) => !hidden(key));
  }
  const baseKeys =
    route.kind === "accounts"
      ? ["username", "email", "primaryRoleName", "secondaryRoleNames", "dioceseName", "authProvider", "providerId", "status"]
      : Object.keys(row);
  return orderDetailKeys(route, withAuditKeys(baseKeys)).filter((key) => shouldRenderKey(route, row, key));
}

function LeaderRankHistory({
  histories,
  loading,
  error,
}: {
  histories?: RankHistoryRow[];
  loading: boolean;
  error?: string;
}) {
  const items = [...(histories ?? [])].sort((left, right) => yearFromDate(right.promotionDate) - yearFromDate(left.promotionDate));

  return (
    <section className="rounded-lg border border-border bg-white px-4 py-3">
      <h2 className="text-xs font-semibold uppercase text-muted">Lịch sử cấp bậc</h2>
      {loading ? <div className="mt-3 h-16 rounded-[8px] bg-surface-2 motion-safe:animate-pulse" /> : null}
      {error ? <p className="mt-2 text-sm text-danger">{error}</p> : null}
      {!loading && !error && items.length === 0 ? <p className="mt-2 text-sm text-muted">Chưa có lịch sử cấp bậc.</p> : null}
      {!loading && !error && items.length ? (
        <ol className="mt-3 space-y-2">
          {items.map((history, index) => (
            <li className="rounded-[8px] border border-surface-2 bg-surface-1/60 px-3 py-2 text-sm text-foreground" key={history.id ?? `${history.newLevel}-${history.promotionDate}-${index}`}>
              {rankHistorySentence(history)}
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}

function withAuditKeys(keys: string[]) {
  const next = [...keys];
  AUDIT_KEYS.forEach((key) => {
    if (!next.includes(key)) next.push(key);
  });
  return next;
}

function orderDetailKeys(route: RouteConfig, keys: string[]) {
  if (route.kind === "dioceses" || route.kind === "deaneries" || route.kind === "parishes") {
    return prioritizeAndSendTail(keys, ORG_PRIMARY_KEYS, [...AUDIT_KEYS, "status"]);
  }

  if (route.kind === "leaders") {
    return prioritizeAndSendTail(keys, LEADER_PRIMARY_KEYS, [...AUDIT_KEYS, "status"]);
  }

  return prioritizeAndSendTail(keys, [], [...AUDIT_KEYS, "status"]);
}

function prioritizeAndSendTail(keys: string[], headKeys: readonly string[], tailKeys: readonly string[]) {
  const seen = new Set<string>();
  const pushExisting = (source: readonly string[]) =>
    source.filter((key) => {
      if (!keys.includes(key) || seen.has(key)) return false;
      seen.add(key);
      return true;
    });

  const head = pushExisting(headKeys);
  const tail = pushExisting(tailKeys);
  const middle = keys.filter((key) => !seen.has(key) && !tailKeys.includes(key));
  return [...head, ...middle, ...tail];
}

function detailItemClass(key: string) {
  return FULL_WIDTH_KEYS.has(key) ? "sm:col-span-2" : undefined;
}

