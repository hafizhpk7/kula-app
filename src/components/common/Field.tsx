import React, { createContext, useContext } from "react";
import { FieldError, errId } from "./FieldError";

export type LatarIsian = "biasa" | "cekung";

/** Id teks bantuan satu kolom. */
export const bantuanId = (fieldId: string) => `${fieldId}-bantuan`;

interface KonteksField {
  id: string;
  invalid: boolean;
  describedBy?: string;
}
const FieldContext = createContext<KonteksField | null>(null);

interface FieldProps {
  /** Id kontrol; dipakai untuk htmlFor, pesan galat, dan teks bantuan. */
  id: string;
  label: React.ReactNode;
  /** Teks bantuan di bawah label, dihubungkan ke kontrol lewat aria-describedby. */
  bantuan?: React.ReactNode;
  /** Pesan galat (GLOSSARY, "Pesan galat"). Bila ada: aria-invalid dan FieldError di bawah kontrol. */
  galat?: string;
  /** Sembunyikan label secara visual; tetap dibaca pembaca layar. */
  labelTersembunyi?: boolean;
  /** Satu Isian, Pilihan, atau IsianPanjang. */
  children: React.ReactNode;
  className?: string;
}

/** Label + kontrol + bantuan + galat (DESIGN.md, Pola · Formulir). */
export const Field: React.FC<FieldProps> = ({ id, label, bantuan, galat, labelTersembunyi = false, children, className = "" }) => {
  const describedBy = [bantuan ? bantuanId(id) : "", galat ? errId(id) : ""].filter(Boolean).join(" ") || undefined;
  return (
    <FieldContext.Provider value={{ id, invalid: Boolean(galat), describedBy }}>
      <div className={`space-y-1.5 ${className}`.trim()}>
        <label htmlFor={id} className={labelTersembunyi ? "sr-only" : "block text-13 font-medium text-text"}>
          {label}
        </label>
        {bantuan && (
          <p id={bantuanId(id)} className="text-12 text-text-2">
            {bantuan}
          </p>
        )}
        {children}
        <FieldError id={id}>{galat}</FieldError>
      </div>
    </FieldContext.Provider>
  );
};

const LATAR: Record<LatarIsian, string> = { biasa: "bg-surface", cekung: "bg-surface-sunken" };
// Warna batas normal diatur aturan global index.css (--field-border, >= 3:1). Aturan global untuk aria-invalid
// kalah spesifisitas dari aturan itu, jadi kolom bergalat diberi kelas border-danger (pola yang sama di halaman lain).
const KONTROL = "w-full px-3 py-2 text-15 rounded-control border text-text";
const kelasBatas = (invalid: unknown) => (invalid === true || invalid === "true" ? "border-danger" : "");

/** Atribut dari Field; atribut yang dikirim langsung ke kontrol menang, aria-describedby digabung. */
function useAtributField(props: { id?: string; "aria-invalid"?: React.AriaAttributes["aria-invalid"]; "aria-describedby"?: string }) {
  const ctx = useContext(FieldContext);
  const describedBy = [ctx?.describedBy, props["aria-describedby"]].filter(Boolean).join(" ") || undefined;
  return {
    id: props.id ?? ctx?.id,
    "aria-invalid": props["aria-invalid"] ?? (ctx?.invalid ? true : undefined),
    "aria-describedby": describedBy
  };
}

interface IsianProps extends React.InputHTMLAttributes<HTMLInputElement> {
  latar?: LatarIsian;
}
export const Isian = React.forwardRef<HTMLInputElement, IsianProps>(({ latar = "biasa", className = "", ...rest }, ref) => {
  const aria = useAtributField(rest);
  return <input ref={ref} {...rest} {...aria} className={`${KONTROL} min-h-[44px] ${LATAR[latar]} ${kelasBatas(aria["aria-invalid"])} ${className}`.trim()} />;
});
Isian.displayName = "Isian";

interface PilihanProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  latar?: LatarIsian;
}
export const Pilihan = React.forwardRef<HTMLSelectElement, PilihanProps>(({ latar = "biasa", className = "", ...rest }, ref) => {
  const aria = useAtributField(rest);
  return <select ref={ref} {...rest} {...aria} className={`${KONTROL} min-h-[44px] ${LATAR[latar]} ${kelasBatas(aria["aria-invalid"])} ${className}`.trim()} />;
});
Pilihan.displayName = "Pilihan";

interface IsianPanjangProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  latar?: LatarIsian;
}
export const IsianPanjang = React.forwardRef<HTMLTextAreaElement, IsianPanjangProps>(
  ({ latar = "biasa", className = "", ...rest }, ref) => {
    const aria = useAtributField(rest);
    return <textarea ref={ref} {...rest} {...aria} className={`${KONTROL} ${LATAR[latar]} ${kelasBatas(aria["aria-invalid"])} ${className}`.trim()} />;
  }
);
IsianPanjang.displayName = "IsianPanjang";
