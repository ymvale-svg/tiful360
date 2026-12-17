import { useEffect, useMemo, useRef, useState } from "react";
import { formatDateTimeDMY } from "@/lib/utils";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { SignaturePad, SignaturePadHandle } from "@/components/SignaturePad";
import {
  FileSignature, Camera, Video, Send, PenTool, Upload,
  ChevronLeft, ChevronRight, Loader2, FileDown, Package, Save, RotateCcw, Trash2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useEmployees } from "@/hooks/useData";
import { useCompany } from "@/hooks/useCompany";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import {
  useProtocolTemplates, resolveTemplate, deriveProtocolTypeFromCategory, substitutePlaceholders,
} from "@/hooks/useProtocolTemplates";
import { buildPlaceholderValues } from "@/lib/handoverFields";
import { buildProtocolPdf } from "@/lib/pdf/lazy";
import { VehicleHandoverFields } from "@/components/vehicles/VehicleHandoverFields";
import { handoverDateError, handoverDetailsNeeded, israelToday, plateDigits, type AssignmentKind } from "@/domain/vehicles/assignments";
import { setHandoverDetails } from "@/services/vehicleAssignments";
import type { ProtocolMedia } from "@/lib/pdf/types";
import { uploadProtocolFile, compressImage, describeUploadError } from "@/lib/protocolUpload";
import { getDomain, type DomainKey } from "@/lib/assetDomains";
import { SignLinkDialog } from "@/components/handover/SignLinkDialog";
import { StepBar, ModeButton, FilePickerButton, CaptureOrPick, PhotoThumbs } from "@/components/handover/handoverControls";
import { signLinkFor, sendSignLink, describeSignEmailReason } from "@/lib/signLink";
import { compressVideo, VIDEO_TARGET_BYTES } from "@/lib/videoCompress";
import {
  saveHandoverDraft, loadHandoverDraft, deleteHandoverDraft, draftKeyForAssets, formatDraftTime,
  type HandoverDraft,
} from "@/lib/handoverDraft";

export interface MultiAssetLike {
  id: string;
  asset_name?: string | null;
  asset_code?: string | null;
  serial_number?: string | null;
  category_id?: string | null;
  group_id?: string | null;
  company_id?: string | null;
  account_username?: string | null;
  account_url?: string | null;
  license_expires_at?: string | null;
  password_expires_at?: string | null;
  custom_fields?: any;
  license_plate?: string | null;
  asset_categories?: {
    category_name?: string | null;
    protocol_type?: string | null;
    domain?: string | null;
  } | null;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** All selected items — must share one domain (enforced by caller). */
  assets: MultiAssetLike[];
  onAssigned?: () => void;
  /** Pre-selects the receiving employee (e.g. from quick assign). */
  defaultEmployeeId?: string;
}

type Step = "details" | "media" | "sign";
type Mode = "on_site" | "remote_sign" | "manual_upload";

const PHYSICAL_QUICK_TEXTS = [
  "הפריטים נמסרו תקינים ובמצב עבודה מלא",
  "הציוד נמסר עם כל האביזרים הנלווים",
];

const NON_PHYSICAL_QUICK_TEXTS: Partial<Record<DomainKey, string[]>> = {
  licenses: [
    "הרישיון הוקצה לשימוש אישי בלבד",
    "המשתמש מאשר שימוש בהתאם לתנאי הרישיון של הספק",
  ],
};

/** Domain-specific wording for the dialog / protocol. */
const DOMAIN_COPY: Partial<Record<DomainKey, { dialogTitle: string; pdfTitle: string; itemsLabel: string }>> = {
  licenses: { dialogTitle: "מסירת רישיונות", pdfTitle: "פרוטוקול הקצאת רישיון", itemsLabel: "הרישיונות בפרוטוקול" },
  training: { dialogTitle: "רישום הדרכות", pdfTitle: "פרוטוקול הדרכה", itemsLabel: "ההדרכות בפרוטוקול" },
  insurance: { dialogTitle: "מסירת פוליסות", pdfTitle: "פרוטוקול מסירת פוליסה", itemsLabel: "הפוליסות בפרוטוקול" },
  real_estate: { dialogTitle: "מסירת נכסים", pdfTitle: "פרוטוקול מסירת נכס", itemsLabel: "הנכסים בפרוטוקול" },
};

export function MultiHandoverFlow({ open, onOpenChange, assets, onAssigned, defaultEmployeeId }: Props) {
  const { data: employees } = useEmployees();
  const { activeCompany, activeCompanyId } = useCompany();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  const [step, setStep] = useState<Step>("details");
  const [mode, setMode] = useState<Mode>("on_site");
  const [employeeId, setEmployeeId] = useState("");
  const [freeText, setFreeText] = useState("");
  // Vehicle log (docs/specs/vehicle-assignments-log.md §3.2): one kind and date for the cars in this handover
  const today = israelToday();
  const [vehicleKind, setVehicleKind] = useState<AssignmentKind>("permanent");
  const [vehicleDate, setVehicleDate] = useState(today);
  const [photos, setPhotos] = useState<File[]>([]);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [attachment, setAttachment] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  /** What the final save is doing right now, shown on the button and announced. */
  const [busyStage, setBusyStage] = useState<string | null>(null);
  const [videoProgress, setVideoProgress] = useState<number | null>(null);
  const [foundDraft, setFoundDraft] = useState<HandoverDraft | null>(null);
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const [signLinkOpen, setSignLinkOpen] = useState(false);
  const [signLinks, setSignLinks] = useState<string[]>([]);
  const [signEmailSent, setSignEmailSent] = useState<boolean | null>(null);

  const issuerSigRef = useRef<SignaturePadHandle>(null);
  const receiverSigRef = useRef<SignaturePadHandle>(null);

  const listEmployee = (employees ?? []).find((e: any) => e.id === employeeId) as any;
  const [fullEmployee, setFullEmployee] = useState<any>(null);
  useEffect(() => {
    if (!open || !employeeId) { setFullEmployee(null); return; }
    let cancelled = false;
    (async () => {
      const { data } = await supabase.from("employees").select("*").eq("id", employeeId).maybeSingle();
      if (!cancelled && data) setFullEmployee(data);
    })();
    return () => { cancelled = true; };
  }, [open, employeeId]);
  const employee = fullEmployee ?? listEmployee;
  const issuerEmployee = (employees ?? []).find((e: any) => e.linked_user_id === user?.id) as any;
  const issuerName = issuerEmployee?.full_name ?? "";

  const firstAsset = assets[0] ?? null;
  const categoryName = firstAsset?.asset_categories?.category_name ?? "";
  const domain: DomainKey = getDomain(firstAsset?.asset_categories as any);
  const isPhysical = domain === "physical";
  const copy = DOMAIN_COPY[domain];
  const quickTexts = isPhysical ? PHYSICAL_QUICK_TEXTS : (NON_PHYSICAL_QUICK_TEXTS[domain] ?? []);

  // Template resolution from the first item's category / sub-category
  const { data: templates = [] } = useProtocolTemplates(activeCompanyId);
  const protocolType = deriveProtocolTypeFromCategory(firstAsset?.asset_categories?.protocol_type ?? "physical");
  const template = useMemo(
    () => resolveTemplate(templates, protocolType as any, activeCompanyId ?? null, firstAsset?.category_id ?? null, firstAsset?.group_id ?? null),
    [templates, protocolType, activeCompanyId, firstAsset?.category_id, firstAsset?.group_id]
  );

  useEffect(() => {
    if (!open) return;
    setStep("details");
    setMode("on_site");
    setEmployeeId(defaultEmployeeId ?? "");
    setFreeText("");
    setVehicleKind("permanent");
    setVehicleDate(israelToday());
    setPhotos([]); setVideoFile(null); setAttachment(null);
    setVideoProgress(null); setDraftSavedAt(null);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps -- reset only when the dialog opens

  // ---- Draft (save mid-process / resume) ----
  const draftKey = assets.length ? draftKeyForAssets(assets.map((a) => a.id)) : null;

  useEffect(() => {
    if (!open || !draftKey) { setFoundDraft(null); return; }
    let cancelled = false;
    (async () => {
      const d = await loadHandoverDraft(draftKey);
      if (!cancelled) setFoundDraft(d);
    })();
    return () => { cancelled = true; };
  }, [open, draftKey]);

  const savingDraftRef = useRef(false);
  const [savingDraft, setSavingDraft] = useState(false);
  /** Returns whether the draft was saved; repeated clicks while saving are ignored. */
  const handleSaveDraft = async (): Promise<boolean> => {
    if (!draftKey || savingDraftRef.current) return false;
    savingDraftRef.current = true;
    setSavingDraft(true);
    const savedAt = new Date().toISOString();
    try {
      await saveHandoverDraft({
        key: draftKey,
        savedAt,
        label: assets.map((a) => a.asset_name ?? "").filter(Boolean).join(", "),
        companyId: activeCompanyId ?? null,
        state: { step, mode, employeeId, freeText, vehicleKind, vehicleDate },
        photos,
        video: videoFile,
      });
      qc.invalidateQueries({ queryKey: ["handover-drafts"] });
      setDraftSavedAt(savedAt);
      setFoundDraft(null);
      toast({ title: "הטיוטה נשמרה", description: "אפשר להמשיך את המסירה מאוחר יותר" });
      return true;
    } catch (error: any) {
      toast({ title: "הטיוטה לא נשמרה במערכת", description: error?.message ?? "יש לנסות שוב", variant: "destructive" });
      return false;
    } finally {
      savingDraftRef.current = false;
      setSavingDraft(false);
    }
  };

  const restoreDraft = () => {
    if (!foundDraft) return;
    const s = foundDraft.state ?? {};
    setStep((s.step as Step) ?? "details");
    setMode((s.mode as Mode) ?? "on_site");
    if (s.employeeId) setEmployeeId(s.employeeId);
    setFreeText(s.freeText ?? "");
    if (typeof s.vehicleKind === "string") setVehicleKind(s.vehicleKind as AssignmentKind);
    if (typeof s.vehicleDate === "string" && !handoverDateError(s.vehicleDate, israelToday())) setVehicleDate(s.vehicleDate);
    setPhotos(foundDraft.photos ?? []);
    setVideoFile(foundDraft.video ?? null);
    setFoundDraft(null);
    toast({ title: "הטיוטה שוחזרה" });
  };

  const discardDraft = async () => {
    if (draftKey) await deleteHandoverDraft(draftKey);
    qc.invalidateQueries({ queryKey: ["handover-drafts"] });
    setFoundDraft(null);
  };

  /** Flattened per-item rows for the protocol PDF. */
  const itemFields = useMemo(() => {
    const rows: { key: string; label: string; value: string }[] = [];
    assets.forEach((a, i) => {
      const prefix = assets.length > 1 ? `פריט ${i + 1} — ` : "";
      rows.push({
        key: `item_${i}_name`,
        label: `${prefix}${isPhysical ? "שם פריט" : "שם"}`,
        value: a.asset_name ?? "",
      });
      if (a.asset_code) rows.push({ key: `item_${i}_code`, label: `${prefix}מזהה`, value: a.asset_code });
      if (isPhysical && a.serial_number)
        rows.push({ key: `item_${i}_serial`, label: `${prefix}מס׳ סידורי`, value: a.serial_number });
      if (a.asset_categories?.category_name)
        rows.push({ key: `item_${i}_cat`, label: `${prefix}קטגוריה`, value: a.asset_categories.category_name });
      if (domain === "licenses" && a.license_expires_at)
        rows.push({ key: `item_${i}_lic`, label: `${prefix}תוקף רישיון`, value: a.license_expires_at });
    });
    return rows.filter((f) => f.value.trim() !== "");
  }, [assets, domain, isPhysical]);

  const renderedBody = useMemo(() => {
    if (!template || !firstAsset) return null;
    return substitutePlaceholders(
      template.body_template,
      buildPlaceholderValues({
        asset: firstAsset as any,
        categoryName,
        employeeName: employee?.full_name ?? "",
        employeeIdNumber: employee?.id_number ?? "",
        companyName: activeCompany?.name ?? "",
        issuerName,
        odometer: null,
      })
    );
  }, [template, firstAsset, categoryName, employee, activeCompany?.name, issuerName]);

  const close = () => onOpenChange(false);

  /** Never close on an accidental tap outside — always ask first. */
  const requestClose = () => setConfirmExit(true);
  // A failed draft save keeps the dialog open, so nothing captured so far is lost.
  const exitWithDraft = async () => { if (!(await handleSaveDraft())) return; setConfirmExit(false); close(); };
  const exitWithoutSaving = () => { setConfirmExit(false); close(); };

  const uploadFile = async (file: Blob, name: string, contentType?: string) =>
    uploadProtocolFile("handover-forms", `${activeCompanyId}/multi/${Date.now()}-${name}`, file, contentType, name);

  const uploadImage = async (file: File) => uploadFile(await compressImage(file), file.name, "image/jpeg");

  const uploadMedia = async (): Promise<ProtocolMedia[]> => {
    const out: ProtocolMedia[] = [];
    const now = new Date().toISOString();
    for (const p of photos) {
      out.push({ url: await uploadImage(p), type: "image", label: null, captured_at: now });
    }
    if (videoFile) {
      setVideoProgress(0);
      try {
        const compressed = await compressVideo(videoFile, VIDEO_TARGET_BYTES, (r) => setVideoProgress(r));
        out.push({
          url: await uploadFile(compressed.blob, compressed.fileName, compressed.contentType),
          type: "video",
          label: "סרטון מסירה",
          captured_at: now,
        });
      } finally {
        setVideoProgress(null);
      }
    }
    return out;
  };

  const buildPdf = async (media: ProtocolMedia[], employeeSig: string | null, issuerSig: string | null) =>
    buildProtocolPdf({
      direction: "handover",
      title: template?.display_name ?? `${copy?.pdfTitle ?? "פרוטוקול משיכה"} — ${assets.length} פריטים`,
      companyName: activeCompany?.name ?? "",
      companyLogoUrl: activeCompany?.logo_url ?? null,
      employeeName: employee?.full_name ?? "",
      employeeIdNumber: employee?.id_number ?? null,
      employeeDepartment: employee?.department ?? null,
      issuerName,
      issuedAt: new Date().toISOString(),
      fields: itemFields,
      bodyText: renderedBody,
      freeText: freeText || null,
      media,
      employeeSignature: employeeSig,
      issuerSignature: issuerSig,
    });

  const applyAssetsUpdate = async () => {
    for (const a of assets) {
      const { error } = await supabase
        .from("assets")
        .update({ current_owner_id: employeeId, status: "in_use" } as any)
        .eq("id", a.id);
      if (error) throw error;
    }
    try {
      await supabase.from("activity_log").insert({
        company_id: activeCompanyId,
        employee_id: employeeId,
        action: `מסירה מרובה: ${assets.length} פריטים`,
        details: `נמסרו ל${employee?.full_name ?? ""}: ${assets.map((a) => a.asset_name).filter(Boolean).join(", ")}`,
        entity_type: "asset",
        entity_id: assets[0]?.id ?? null,
        performed_by: user?.id,
      } as any);
    } catch (e) {
      console.warn("activity_log insert (multi handover) failed:", e);
    }
    await applyVehicleLog();
  };

  /** The cars' kind and real date to the vehicle log. The handover is already saved: a failure only warns. */
  const vehicles = assets.filter((a) => a.asset_categories?.protocol_type === "vehicle" || !!plateDigits(a.license_plate));
  const applyVehicleLog = async () => {
    if (!vehicles.length || !handoverDetailsNeeded({ date: vehicleDate, kind: vehicleKind, isReturn: false }, today)) return;
    const failed: string[] = [];
    for (const a of vehicles) {
      try { await setHandoverDetails(supabase, a.id, vehicleDate, vehicleKind); }
      catch (e) { failed.push(`${a.asset_name ?? a.asset_code ?? ""}: ${e instanceof Error ? e.message : String(e)}`); }
    }
    qc.invalidateQueries({ queryKey: ["vehicle-assignments"] });
    if (failed.length) {
      toast({ title: "המסירה נשמרה, אבל יומן הרכבים לא עודכן", description: `${failed.join(" · ")} — אפשר לתקן בלשונית "יומן רכבים".`, variant: "destructive" });
    }
  };
  const vehicleFieldsInvalid = vehicles.length > 0 && !!handoverDateError(vehicleDate, today);

  const insertForms = async (values: Record<string, any>, media: ProtocolMedia[]) => {
    const baseSnapshot = {
      direction: "handover",
      title: template?.display_name ?? null,
      company_name: activeCompany?.name ?? "",
      company_logo_url: activeCompany?.logo_url ?? null,
      employee_name: employee?.full_name ?? "",
      employee_id_number: employee?.id_number ?? null,
      employee_department: employee?.department ?? null,
      issuer_name: issuerName,
      issued_at: new Date().toISOString(),
      fields: itemFields,
      body_text: renderedBody,
      free_text: freeText || null,
      media,
      items: assets.map((a) => ({ id: a.id, name: a.asset_name, code: a.asset_code, serial: a.serial_number })),
    };
    const inserted: { id: string; sign_token: string; short_code?: string | null }[] = [];
    for (const a of assets) {
      const payload = {
        company_id: activeCompanyId,
        asset_id: a.id,
        employee_id: employeeId,
        group_id: a.group_id ?? null,
        protocol_type: protocolType,
        direction: "handover",
        delivery_method: mode,
        selected_fields: itemFields as any,
        free_text: freeText || null,
        created_by: user?.id,
        ...values,
        form_snapshot: { ...baseSnapshot, ...(values.form_snapshot ?? {}) } as any,
      } as any;

      // Reuse a pending form for the same item/employee instead of creating a duplicate.
      const { data: existing } = await supabase
        .from("asset_handover_forms")
        .select("id")
        .eq("asset_id", a.id)
        .eq("employee_id", employeeId)
        .eq("direction", "handover")
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      const query = existing?.id
        ? supabase.from("asset_handover_forms").update(payload).eq("id", existing.id)
        : supabase.from("asset_handover_forms").insert(payload);
      const { data, error } = await query.select("id, sign_token, short_code").single();
      if (error) throw error;
      inserted.push(data as { id: string; sign_token: string; short_code?: string | null });
    }

    return inserted;
  };

  /** One email with the combined protocol (recipient resolved server-side). */
  const sendProtocolEmail = async (formId: string | undefined) => {
    if (!employeeId || !formId) return;
    try {
      const { data, error } = await supabase.functions.invoke("send-handover-protocol-email", {
        body: {
          employeeId,
          formId,
          idempotencyKey: `multi-handover-${Date.now()}`,
          templateData: {
            employeeName: employee?.full_name ?? "",
            itemName: `${assets.length} פריטים`,
            itemCode: assets.map((a) => a.asset_code).filter(Boolean).join(", "),
            direction: "handover",
            title: template?.display_name ?? null,
            issuerName,
            issuedAt: formatDateTimeDMY(new Date()),
            fields: itemFields.map((f) => ({ label: f.label, value: String(f.value ?? "") })),
            notes: freeText || null,
          },
        },
      });
      if (error) throw error;
      if (data && data.success === false) {
        toast({
          title: "הפרוטוקול נשמר, אך לא נשלח במייל",
          description: data.reason === "no_email" ? "לעובד אין כתובת מייל בתיק העובד" : "שליחת המייל נחסמה",
        });
      }
    } catch (e) {
      console.error("protocol email failed", e);
      toast({ title: "הפרוטוקול נשמר, אך שליחת המייל נכשלה", variant: "destructive" });
    }
  };

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["assets"] });
    qc.invalidateQueries({ queryKey: ["activity-log"] });
    qc.invalidateQueries({ queryKey: ["handover-forms"] });
    qc.invalidateQueries({ queryKey: ["pending-handover"] });
  };

  const handleSignNow = async () => {
    const receiver = receiverSigRef.current?.getDataUrl();
    const issuer = issuerSigRef.current?.getDataUrl();
    if (!receiver && !attachment) {
      toast({ title: "חסרה חתימת העובד או מסמך חתום מצורף", variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      setBusyStage("מעלה תמונות וקבצים…");
      const media = await uploadMedia();
      let attachedUrl: string | null = null;
      if (attachment) attachedUrl = await uploadFile(attachment, attachment.name);

      let pdfUrl: string | null = null;
      if (attachment && attachment.type === "application/pdf" && !receiver) {
        pdfUrl = attachedUrl;
      } else {
        setBusyStage("מפיק PDF…");
        const blob = await buildPdf(media, receiver ?? null, issuer ?? null);
        pdfUrl = await uploadFile(blob, "protocol.pdf", "application/pdf");
      }

      const signedRows = await insertForms({
        status: "signed",
        form_snapshot: { employee_signature: receiver, issuer_signature: issuer },
        signature_data: receiver,
        issuer_signature: issuer,
        attached_document_url: attachedUrl,
        media: media as any,
        pdf_url: pdfUrl,
        signed_at: new Date().toISOString(),
      }, media);
      setBusyStage("שומר את הפרוטוקול…");
      await applyAssetsUpdate();
      setBusyStage("שולח מייל לעובד…");
      await sendProtocolEmail(signedRows[0]?.id);

      toast({
        title: "הפרוטוקול נחתם ונשמר",
        description: `${assets.length} פריטים שויכו לעובד, המסמך נוסף לאזור האישי ונשלח במייל`,
      });
      invalidate();
      if (draftKey) await deleteHandoverDraft(draftKey);
      qc.invalidateQueries({ queryKey: ["handover-drafts"] });
      onAssigned?.();
      close();
    } catch (e: any) {
      toast({ title: "שגיאה בשמירת הפרוטוקול", description: describeUploadError(e), variant: "destructive" });
    } finally {
      setBusy(false);
      setBusyStage(null);
    }
  };

  const handleSendRemote = async () => {
    setBusy(true);
    try {
      setBusyStage("מעלה תמונות וקבצים…");
      const media = await uploadMedia();
      const issuer = issuerSigRef.current?.getDataUrl() ?? null;
      const rows = await insertForms({
        status: "pending",
        form_snapshot: { issuer_signature: issuer },
        issuer_signature: issuer,
        media: media as any,
      }, media);
      await applyAssetsUpdate();
      setBusyStage("שולח קישור לחתימה…");
      const { links, sent, reason } = await sendSignLink(
        rows.map((r) => r.id),
        rows.map((r) => signLinkFor(r.sign_token, (r as any).short_code)),
      );
      setSignLinks(links);
      setSignEmailSent(sent);
      toast({
        title: "נשלח לחתימה",
        description: sent
          ? `נשלח מייל לעובד עם קישור לחתימה על ${assets.length} פרוטוקולים`
          : `${describeSignEmailReason(reason)} — ${assets.length} פרוטוקולים ממתינים לעובד בפורטל`,
        variant: sent ? undefined : "destructive",
      });
      invalidate();
      if (draftKey) await deleteHandoverDraft(draftKey);
      qc.invalidateQueries({ queryKey: ["handover-drafts"] });
      onAssigned?.();
      close();
      setSignLinkOpen(true);
    } catch (e: any) {
      toast({ title: "שגיאה בשמירת הפרוטוקול", description: describeUploadError(e), variant: "destructive" });
    } finally {
      setBusy(false);
      setBusyStage(null);
    }
  };

  const handlePreview = async () => {
    try {
      const blob = await buildPdf([], null, null);
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank");
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e: any) {
      toast({ title: "שגיאה בתצוגה מקדימה", description: e.message, variant: "destructive" });
    }
  };

  if (!assets.length) return null;

  return (
    <>
    <Dialog open={open} onOpenChange={(o) => (o ? onOpenChange(true) : requestClose())}>
      <DialogContent
        dir="rtl"
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => { e.preventDefault(); requestClose(); }}
        className="max-w-2xl w-[100vw] h-[100dvh] sm:h-auto sm:w-full sm:max-h-[92vh] overflow-y-auto rounded-none sm:rounded-lg p-4 sm:p-6"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base sm:text-lg">
            <FileSignature className="w-5 h-5 text-primary" />
            {copy?.dialogTitle ?? "מסירה מרובה"} — {assets.length} פריטים
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            פרוטוקול אחד חתום עבור כל הפריטים
            {template && <span className="block mt-0.5">תבנית: {template.display_name}</span>}
          </DialogDescription>
        </DialogHeader>

        {foundDraft && (
          <div className="rounded-lg border border-primary/40 bg-primary/5 p-3 space-y-2">
            <p className="text-sm">
              נמצאה טיוטה שמורה מ־{formatDraftTime(foundDraft.savedAt)}
              {foundDraft.savedByName ? ` (${foundDraft.savedByName})` : ""}. לשחזר ולהמשיך מהמקום שבו הפסקת?
            </p>
            {foundDraft.remoteOnly && foundDraft.hasMedia && (
              <p className="text-xs text-muted-foreground">
                הצילומים שצורפו נשמרו במכשיר שבו נפתח התהליך ואינם זמינים כאן.
              </p>
            )}
            <div className="flex gap-2">
              <Button size="sm" className="gap-1.5" onClick={restoreDraft}>
                <RotateCcw className="w-4 h-4" /> שחזר טיוטה
              </Button>
              <Button size="sm" variant="outline" className="gap-1.5" onClick={discardDraft}>
                <Trash2 className="w-4 h-4" /> מחק טיוטה
              </Button>
            </div>
          </div>
        )}

        <StepBar step={step} withMedia={isPhysical} />

        <div className="flex items-center justify-between gap-2 -mt-1">
          <Button type="button" variant="ghost" size="sm" className="gap-1.5 text-xs" onClick={() => { void handleSaveDraft(); }} loading={savingDraft} loadingText="שומר טיוטה…" disabled={busy}>
            <Save className="w-4 h-4" aria-hidden="true" /> שמור כטיוטה
          </Button>
          {draftSavedAt && (
            <span className="text-xs text-muted-foreground" role="status">נשמר {formatDraftTime(draftSavedAt)}</span>
          )}
        </div>

        {step === "details" && (
          <div className="space-y-4">
            <div>
              <Label className="text-sm mb-1.5 block">עובד מקבל</Label>
              <SearchableSelect
                value={employeeId}
                onChange={setEmployeeId}
                options={(employees ?? [])
                  .filter((e: any) => e.status === "active" || e.status === "onboarding")
                  .map((e: any) => ({ value: e.id, label: `${e.full_name} (${e.employee_code})` }))}
                placeholder="בחר עובד..."
              />
            </div>

            <div>
              <Label className="text-sm mb-2 block">{copy?.itemsLabel ?? "הפריטים בפרוטוקול"}</Label>
              <div className="space-y-1.5 max-h-56 overflow-y-auto rounded-lg border p-2">
                {assets.map((a, i) => (
                  <div key={a.id} className="flex items-center gap-2 py-1 px-1 text-sm">
                    <Package className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="font-medium">{i + 1}. {a.asset_name}</span>
                    <span className="text-muted-foreground font-mono text-xs">{a.asset_code}</span>
                    {isPhysical && a.serial_number && (
                      <span className="text-muted-foreground text-xs">סידורי: {a.serial_number}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {vehicles.length > 0 && (
              <VehicleHandoverFields isReturn={false} kind={vehicleKind} onKindChange={setVehicleKind} date={vehicleDate} onDateChange={setVehicleDate} today={today} />
            )}

            <div>
              <Label htmlFor="multihando-f1" className="text-sm mb-1.5 block">הערות</Label>
              <Textarea id="multihando-f1" value={freeText} onChange={(e) => setFreeText(e.target.value)} rows={3} dir="rtl" />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {quickTexts.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setFreeText((prev) => (prev ? `${prev}\n${t}` : t))}
                    className="min-h-8 text-xs px-2.5 py-1 rounded-full bg-muted hover:bg-muted/70"
                  >
                    + {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <Button variant="outline" className="flex-1" onClick={requestClose}>ביטול</Button>
              <Button className="flex-1 gap-1" disabled={!employeeId || vehicleFieldsInvalid} onClick={() => setStep(isPhysical ? "media" : "sign")}>
                המשך <ChevronLeft className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {isPhysical && step === "media" && (
          <div className="space-y-4">
            <div className="space-y-2">
              <CaptureOrPick
                icon={<Camera className="w-4 h-4" aria-hidden="true" />}
                cameraLabel="צילום תמונות של הפריטים"
                galleryLabel="בחירת תמונות מהגלריה"
                accept="image/*"
                multiple
                onFiles={(files) => setPhotos((prev) => [...prev, ...files])}
              />
              <PhotoThumbs photos={photos} onRemove={(i) => setPhotos((prev) => prev.filter((_, idx) => idx !== i))} />
              <CaptureOrPick
                icon={<Video className="w-4 h-4" aria-hidden="true" />}
                cameraLabel={videoFile ? videoFile.name : "צילום סרטון קצר (עד 60 שניות)"}
                galleryLabel="בחירת סרטון מהגלריה"
                accept="video/*"
                onFiles={(files) => setVideoFile(files[0] ?? null)}
              />
              <p className="text-xs text-muted-foreground">
                הסרטון יכווץ אוטומטית לפחות מ‑10 מ"ב לפני השמירה — השאירו את המסך פתוח עד הסיום.
              </p>
            </div>

            <div className="flex gap-2 pt-1">
              <Button variant="outline" className="flex-1 gap-1" onClick={() => setStep("details")}>
                <ChevronRight className="w-4 h-4" /> חזרה
              </Button>
              <Button className="flex-1 gap-1" onClick={() => setStep("sign")}>
                המשך <ChevronLeft className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {step === "sign" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" role="group" aria-label="אופן החתימה">
              <ModeButton active={mode === "on_site"} onClick={() => setMode("on_site")} icon={<PenTool className="w-4 h-4" />} title="חתימה במקום" />
              <ModeButton active={mode === "remote_sign"} onClick={() => setMode("remote_sign")} icon={<Send className="w-4 h-4" />} title="שליחה לחתימה" />
              <ModeButton active={mode === "manual_upload"} onClick={() => setMode("manual_upload")} icon={<Upload className="w-4 h-4" />} title="העלאת מסמך חתום" />
            </div>

            <Button variant="outline" size="sm" className="gap-1.5" onClick={handlePreview} loadingText="מפיק תצוגה מקדימה…">
              <FileDown className="w-4 h-4" /> תצוגה מקדימה של הפרוטוקול
            </Button>

            {mode !== "manual_upload" && (
              <SignaturePad ref={issuerSigRef} label={isPhysical ? "חתימת נציג התפעול" : "חתימת נותן הגישה"} height={140} />
            )}
            {mode === "on_site" && (
              <SignaturePad ref={receiverSigRef} label="חתימת העובד המקבל" height={140} />
            )}
            {mode === "manual_upload" && (
              <FilePickerButton
                icon={<Upload className="w-4 h-4" />}
                label={attachment ? attachment.name : "בחר מסמך חתום (PDF / תמונה)"}
                accept="application/pdf,image/*"
                onFiles={(files) => setAttachment(files[0] ?? null)}
              />
            )}

            <div className="flex gap-2 pt-1">
              <Button variant="outline" className="flex-1 gap-1" onClick={() => setStep(isPhysical ? "media" : "details")}>
                <ChevronRight className="w-4 h-4" /> חזרה
              </Button>
              <Button
                className="flex-1"
                disabled={busy}
                onClick={mode === "remote_sign" ? handleSendRemote : handleSignNow}
              >
                {busy ? (
                  <span className="inline-flex items-center gap-2 text-sm">
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    {videoProgress !== null ? `מכווץ סרטון… ${Math.round(videoProgress * 100)}%` : (busyStage ?? "שומר…")}
                  </span>
                ) : mode === "remote_sign" ? "שלח לחתימה" : "סיים ושמור"}
              </Button>
              <p role="status" className="sr-only">{busy ? (videoProgress !== null ? `מכווץ סרטון… ${Math.round(videoProgress * 100)}%` : busyStage ?? "") : ""}</p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>

      <AlertDialog open={confirmExit} onOpenChange={setConfirmExit}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>לצאת מהתהליך?</AlertDialogTitle>
            <AlertDialogDescription>
              האם אתה בטוח שברצונך לצאת מהתהליך? אפשר לשמור טיוטה ולהמשיך מאוחר יותר.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-2">
            <AlertDialogCancel>המשך בתהליך</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); exitWithDraft(); }}>
              שמור טיוטה וצא
            </AlertDialogAction>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => { e.preventDefault(); exitWithoutSaving(); }}
            >
              צא ללא שמירה
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <SignLinkDialog
        open={signLinkOpen}
        onOpenChange={setSignLinkOpen}
        links={signLinks}
        employeeName={employee?.full_name}
        emailSent={signEmailSent}
      />
    </>
  );
}

