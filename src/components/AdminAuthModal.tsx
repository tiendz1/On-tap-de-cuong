import { useState } from 'react';
import { Loader2, Lock, LogIn, ShieldCheck, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import { useBackdropDismiss } from '../hooks/useBackdropDismiss';
import {
  isFirebaseConfigured,
  signInAdminWithEmail,
  signInAdminWithGoogle,
  signOutAdmin,
} from '../services/firebase';

interface AdminAuthModalProps {
  currentUser: User | null;
  isAdmin: boolean;
  checkingAdmin: boolean;
  onClose: () => void;
}

function formatAuthError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err || '');
  if (msg.includes('auth/operation-not-allowed')) {
    return 'Phương thức đăng nhập này chưa được bật trên Firebase Console. Hãy vào Firebase Console > Authentication > Sign-in method > bật Google (và/hoặc Email/Password) rồi bấm Save.';
  }
  if (msg.includes('auth/unauthorized-domain')) {
    return `Tên miền "${window.location.hostname}" chưa được cấp phép đăng nhập. Vào Firebase Console > Authentication > Settings > Authorized domains > bấm Add domain và thêm "${window.location.hostname}".`;
  }
  if (msg.includes('auth/popup-blocked')) {
    return 'Trình duyệt đang chặn popup của Google. Hãy cho phép popup cho trang web này hoặc đăng nhập bằng Email và mật khẩu.';
  }
  if (msg.includes('auth/popup-closed-by-user')) {
    return 'Bạn đã đóng cửa sổ đăng nhập Google trước khi hoàn tất.';
  }
  if (
    msg.includes('auth/invalid-credential') ||
    msg.includes('auth/wrong-password') ||
    msg.includes('auth/user-not-found')
  ) {
    return 'Sai email hoặc mật khẩu (hoặc bạn chưa tạo tài khoản này trong Firebase Console > Authentication > Users > Add user).';
  }
  return msg || 'Đăng nhập thất bại. Vui lòng kiểm tra cấu hình Firebase Authentication.';
}

export function AdminAuthModal({
  currentUser,
  isAdmin,
  checkingAdmin,
  onClose,
}: AdminAuthModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const backdropDismiss = useBackdropDismiss(onClose);

  async function handleGoogleLogin() {
    setError(null);
    setLoading(true);
    try {
      await signInAdminWithGoogle();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setError(null);
    setLoading(true);
    try {
      await signInAdminWithEmail(email, password);
      setPassword('');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    setLoading(true);
    try {
      await signOutAdmin();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="animate-backdrop-fade fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4"
      {...backdropDismiss}
      role="dialog"
      aria-modal="true"
      aria-label="Đăng nhập quản trị viên"
    >
      <div
        className="surface-popover animate-modal-in max-h-[calc(100dvh-2rem)] w-full min-w-0 max-w-[min(28rem,calc(100vw-1.5rem))] overflow-y-auto overflow-x-hidden p-4 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="mb-4 flex items-center justify-between border-b pb-3"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5" style={{ color: 'var(--accent)' }} />
            <h2 className="text-xl font-bold">Quản trị</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary p-1.5"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!isFirebaseConfigured ? (
          <div className="space-y-3 text-sm">
            <div
              className="rounded-lg border p-4"
              style={{ borderColor: 'var(--warn)', backgroundColor: 'var(--warn-soft)' }}
            >
              <div className="font-semibold" style={{ color: 'var(--warn)' }}>
                Chưa kết nối Firebase
              </div>
              <p className="mt-1 mb-0" style={{ color: 'var(--text-secondary)' }}>
                Đang chạy cục bộ. Cấu hình <code>VITE_FIREBASE_*</code> để bật thư viện chung.
              </p>
            </div>
          </div>
        ) : currentUser ? (
          <div className="space-y-4">
            <div className="surface-subtle p-4 text-sm">
              <div style={{ color: 'var(--text-secondary)' }}>Đang đăng nhập</div>
              <div className="mt-0.5 text-base font-semibold">
                {currentUser.email || currentUser.displayName || currentUser.uid}
              </div>
              <div className="mt-1 text-xs tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                UID: {currentUser.uid}
              </div>
            </div>

            {checkingAdmin ? (
              <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                <Loader2 className="h-4 w-4 animate-spin" />
                Đang kiểm tra quyền...
              </div>
            ) : isAdmin ? (
              <div
                className="rounded-lg border p-3.5 text-sm font-medium"
                style={{ borderColor: 'var(--ok)', backgroundColor: 'var(--ok-soft)', color: 'var(--ok)' }}
              >
                Đã xác thực quyền quản trị.
              </div>
            ) : (
              <div
                className="rounded-lg border p-3.5 text-sm"
                style={{ borderColor: 'var(--warn)', backgroundColor: 'var(--warn-soft)' }}
              >
                <div className="font-semibold" style={{ color: 'var(--warn)' }}>
                  Chưa có quyền quản trị
                </div>
                <p className="mt-1 mb-0" style={{ color: 'var(--text-secondary)' }}>
                  Thêm <code>{currentUser.uid}</code> hoặc <code>{currentUser.email}</code> vào collection <code>admins</code> trên Firestore.
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={loading}
                onClick={handleLogout}
                className="btn-secondary px-4 py-2 text-sm"
              >
                Đăng xuất
              </button>
              <button type="button" onClick={onClose} className="btn-primary px-4 py-2 text-sm">
                Đóng
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Đăng nhập để tải lên, sửa hoặc xóa đề cương.
            </p>

            {error && (
              <div
                className="rounded-lg border p-3 text-sm leading-relaxed"
                style={{ borderColor: 'var(--err)', backgroundColor: 'var(--err-soft)', color: 'var(--err)' }}
              >
                {error}
              </div>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleLogin}
              className="btn-primary flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
              Đăng nhập bằng Google
            </button>

            <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
              <div className="h-px flex-1" style={{ backgroundColor: 'var(--border)' }} />
              <span>hoặc Email và mật khẩu</span>
              <div className="h-px flex-1" style={{ backgroundColor: 'var(--border)' }} />
            </div>

            <form onSubmit={handleEmailLogin} className="space-y-3">
              <div>
                <label className="mb-1 block text-sm font-medium">Email Admin</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email bạn tạo trong Firebase Authentication"
                  className="input-field w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Mật khẩu</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mật khẩu bạn đặt trong Firebase Users"
                  className="input-field w-full px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="btn-secondary flex w-full items-center justify-center gap-2 px-4 py-2 text-sm"
              >
                <Lock className="h-4 w-4" />
                Đăng nhập bằng Email
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
