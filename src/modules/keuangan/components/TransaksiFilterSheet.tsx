import React from "react";
import { Link } from "react-router-dom";
import { Repeat, Search } from "lucide-react";
import { BottomSheet } from "../../../components/common/BottomSheet";
import { Category, Wallet } from "../types";
import { Tombol } from "../../../components/common/Tombol";
import { Field, Isian, Pilihan } from "../../../components/common/Field";

export interface TransaksiFilters {
  categoryId: string;
  member: string; // "all" | "me" | uid
  query: string;
  walletId: string; // "all" | id dompet
}

export const FILTER_TRANSAKSI_AWAL: TransaksiFilters = { categoryId: "all", member: "all", query: "", walletId: "all" };

export function hitungFilterTransaksi(f: TransaksiFilters): number {
  return (f.categoryId !== "all" ? 1 : 0) + (f.member !== "all" ? 1 : 0) + (f.query.trim() ? 1 : 0) + (f.walletId !== "all" ? 1 : 0);
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  filters: TransaksiFilters;
  onChange: (f: TransaksiFilters) => void;
  categories: Category[];
  members: { uid: string; displayName: string }[];
  wallets: Wallet[];
  hasil: number;
  /** Kolom cari sudah ada di halaman (HP): jangan diulang di lembar. */
  tanpaCari?: boolean;
}

/** Isian filter: dipakai di lembar (HP) dan di panel samping (desktop). idAwal mencegah id kembar. */
export const TransaksiFilterFields: React.FC<{
  filters: TransaksiFilters;
  onChange: (f: TransaksiFilters) => void;
  categories: Category[];
  members: { uid: string; displayName: string }[];
  wallets: Wallet[];
  idAwal: string;
  tanpaCari?: boolean;
}> = ({ filters, onChange, categories, members, wallets, idAwal, tanpaCari }) => {
  const set = (patch: Partial<TransaksiFilters>) => onChange({ ...filters, ...patch });

  return (
    <div className="space-y-4 text-14">
      {!tanpaCari && (
      <Field id={`${idAwal}-cari`} label="Cari">
        <div className="relative">
          <Search className="w-4 h-4 text-text-2 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Isian
            type="text"
            value={filters.query}
            onChange={(e) => set({ query: e.target.value })}
            placeholder="Cari catatan atau kategori"
            className="pl-9"
          />
        </div>
      </Field>
      )}

      <Field id={`${idAwal}-kategori`} label="Kategori">
        <Pilihan
          value={filters.categoryId}
          onChange={(e) => set({ categoryId: e.target.value })}
        >
          <option value="all">Semua kategori</option>
          {/* Dikelompokkan per jenis: "Lainnya" ada di pengeluaran dan di pemasukan */}
          {(["expense", "income"] as const).map((jenis) => (
            <optgroup key={jenis} label={jenis === "expense" ? "Pengeluaran" : "Pemasukan"}>
              {categories
                .filter((c) => c.type === jenis)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.archived ? "(Diarsipkan)" : ""}
                  </option>
                ))}
            </optgroup>
          ))}
        </Pilihan>
      </Field>

      {wallets.length > 1 && (
        <Field id={`${idAwal}-dompet`} label="Dompet">
          <Pilihan
            value={filters.walletId}
            onChange={(e) => set({ walletId: e.target.value })}
          >
            <option value="all">Semua dompet</option>
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} {w.archived ? "(Diarsipkan)" : ""}
              </option>
            ))}
          </Pilihan>
        </Field>
      )}

      <Field id={`${idAwal}-anggota`} label="Anggota">
        <Pilihan
          value={filters.member}
          onChange={(e) => set({ member: e.target.value })}
        >
          <option value="all">Semua anggota</option>
          <option value="me">Saya</option>
          {members.map((m) => (
            <option key={m.uid} value={m.uid}>
              {m.displayName}
            </option>
          ))}
        </Pilihan>
      </Field>
    </div>
  );
};

/** Kategori, anggota, dan pencarian Transaksi: dikumpulkan di satu lembar. */
export const TransaksiFilterSheet: React.FC<Props> = ({
  isOpen,
  onClose,
  filters,
  onChange,
  categories,
  members,
  wallets,
  hasil,
  tanpaCari
}) => {
  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Filter transaksi"
      titleId="transaksi-filter-title"
      footer={
        <div className="flex items-center gap-2">
          <Tombol nada="sekunder" ukuran="besar"
            onClick={() => onChange(FILTER_TRANSAKSI_AWAL)}
          >
            Reset
          </Tombol>
          <Tombol ukuran="besar"
            onClick={onClose} className="flex-1"
          >
            Lihat {hasil} transaksi
          </Tombol>
        </div>
      }
    >
      <div className="space-y-4 text-14">
        <TransaksiFilterFields
          filters={filters}
          onChange={onChange}
          categories={categories}
          members={members}
          wallets={wallets}
          idAwal="tf"
          tanpaCari={tanpaCari}
        />

        <Link
          to="/keuangan-keluarga/pengaturan"
          onClick={onClose}
          className="flex items-center gap-2 text-13 text-primary-text font-medium hover:underline min-h-[44px]"
        >
          <Repeat className="w-4 h-4" />
          <span>Transaksi berulang</span>
        </Link>
      </div>
    </BottomSheet>
  );
};
