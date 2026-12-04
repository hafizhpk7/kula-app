import React, { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogOut, Settings } from "lucide-react";
import { APP_NAME, LOGIN_EMAIL_DOMAIN } from "../../config/app";
import { useAuth } from "../../context/AuthContext";
import { PAGE_CONTAINER } from "../../config/layout";
import { getAccountName, emailToUsername } from "../../utils/loginIdentity";
import { KulaLogo } from "../../components/common/KulaLogo";

export const ShellHeader: React.FC = () => {
  const { user, cloudSyncStatus, signOut, isGuest } = useAuth();
  const navigate = useNavigate();

  const [isAvatarMenuOpen, setIsAvatarMenuOpen] = useState(false);
  const avatarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (avatarRef.current && !avatarRef.current.contains(event.target as Node)) {
        setIsAvatarMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const accountName = getAccountName(user);
  const isInternalDomain = Boolean(user?.email && user.email.endsWith(`@${LOGIN_EMAIL_DOMAIN}`));
  const subLineText = isInternalDomain ? `@${emailToUsername(user?.email)}` : (user?.email || "");

  return (
    <header className="bg-surface border-b border-border sticky top-0 z-30 transition-colors no-print">
      <div className={`${PAGE_CONTAINER} h-16 flex items-center justify-between gap-3`}>
        {/* Brand Link */}
        <Link
          to="/"
          className="flex items-center gap-2 min-h-[44px] font-display text-[24px] text-text hover:opacity-90 transition cursor-pointer"
        >
          <KulaLogo size={40} alt="" />
          <span>{APP_NAME}</span>
        </Link>

        {/* Kanan: chip sinkron yang tenang dan akun. Pilihan tema ada di Pengaturan dan menu akun, bukan di bilah atas. */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Quiet Sync Status Chip */}
          {user && (
            <div className="hidden sm:flex items-center gap-1.5 text-[12px] text-text-2 px-2 py-1 rounded-chip bg-surface-sunken/60 border border-border" title="Status sinkronisasi">
              <span
                className={`w-2 h-2 rounded-full ${
                  cloudSyncStatus === "synced"
                    ? "bg-primary"
                    : cloudSyncStatus === "syncing"
                    ? "bg-warning"
                    : "bg-danger"
                }`}
              />
              <span>
                {cloudSyncStatus === "synced"
                  ? "Tersinkron"
                  : cloudSyncStatus === "syncing"
                  ? "Menyinkronkan..."
                  : "Offline"}
              </span>
            </div>
          )}

          {/* User Account / Avatar Dropdown */}
          <div className="relative" ref={avatarRef}>
            <button
              type="button"
              onClick={() => {
                if (isGuest) {
                  navigate("/pengaturan");
                } else {
                  setIsAvatarMenuOpen((prev) => !prev);
                }
              }}
              className="w-11 h-11 rounded-full bg-accent-tint text-accent-text flex items-center justify-center text-[15px] font-medium overflow-hidden transition cursor-pointer hover:opacity-90 border border-border"
              aria-label="Menu akun"
              aria-expanded={isAvatarMenuOpen}
            >
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={accountName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{accountName.slice(0, 1).toUpperCase()}</span>
              )}
            </button>

            {isAvatarMenuOpen && user && (
              <div
                className="absolute right-0 top-full mt-1.5 w-60 bg-surface rounded-card border border-border py-1.5 z-50 divide-y divide-border"
                style={{ boxShadow: "var(--shadow-popover)" }}
              >
                <div className="px-3.5 py-2">
                  <p className="text-[13px] font-medium text-text truncate">
                    {accountName}
                  </p>
                  <p className="text-[12px] text-text-2 truncate">{subLineText}</p>
                </div>
                <div className="py-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAvatarMenuOpen(false);
                      navigate("/pengaturan");
                    }}
                    className="w-full text-left px-3.5 py-2 text-[13px] text-text hover:bg-surface-sunken flex items-center gap-2 cursor-pointer"
                  >
                    <Settings className="w-4 h-4 text-text-2" />
                    <span>Pengaturan & akun</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setIsAvatarMenuOpen(false);
                      try {
                        await signOut();
                      } catch (e) {}
                    }}
                    className="w-full text-left px-3.5 py-2 text-[13px] text-danger-text hover:bg-danger-tint flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
