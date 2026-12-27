export type ToastTone = 'success' | 'info' | 'warning' | 'error';

type SwalType = typeof import('sweetalert2').default;
let swalPromise: Promise<SwalType> | null = null;

function loadSwal(): Promise<SwalType> {
  if (!swalPromise) {
    swalPromise = import('sweetalert2').then((m) => m.default);
  }
  return swalPromise;
}

export function showToast(title: string, icon: ToastTone = 'success'): void {
  void loadSwal().then((Swal) =>
    Swal.fire({
      toast: true,
      position: 'bottom-end',
      showConfirmButton: false,
      timer: 2800,
      timerProgressBar: true,
      icon,
      title,
      customClass: {
        popup: 'animexx-swal-toast',
        title: 'text-sm font-semibold text-white',
      },
      didOpen: (toast) => {
        toast.addEventListener('mouseenter', Swal.stopTimer);
        toast.addEventListener('mouseleave', Swal.resumeTimer);
      },
    })
  );
}

export async function confirmDialog(options: {
  title: string;
  text: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}): Promise<boolean> {
  const Swal = await loadSwal();
  const result = await Swal.fire({
    icon: options.danger ? 'warning' : 'question',
    title: options.title,
    text: options.text,
    showCancelButton: true,
    reverseButtons: true,
    focusCancel: options.danger ?? false,
    confirmButtonText: options.confirmText ?? 'Ya, Lanjutkan',
    cancelButtonText: options.cancelText ?? 'Batal',
    iconColor: options.danger ? '#F43F5E' : '#F5B731',
    buttonsStyling: true,
    customClass: {
      popup: 'animexx-swal-popup',
      title: 'animexx-swal-title',
      htmlContainer: 'animexx-swal-html',
      confirmButton: options.danger ? 'animexx-swal-confirm-danger' : 'animexx-swal-confirm',
      cancelButton: 'animexx-swal-cancel',
    },
  });
  return result.isConfirmed;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function promptAuthRequired(actionLabel = 'Watchlist & Riwayat'): Promise<boolean> {
  const Swal = await loadSwal();
  const safeLabel = escapeHtml(actionLabel);
  const result = await Swal.fire({
    icon: 'info',
    title: 'Masuk ke Akun Animexx',
    html: `<p>Fitur <strong>${safeLabel}</strong> bersifat pribadi dan tersimpan ke akun kamu agar progres tontonan aman lintas perangkat.</p><p class="mt-2 text-xs text-slate-400">Kamu tetap bisa menonton anime gratis tanpa login kapan saja.</p>`,
    showCancelButton: true,
    confirmButtonText: 'Masuk / Daftar Akun',
    cancelButtonText: 'Nanti Saja',
    iconColor: '#F5B731',
    customClass: {
      popup: 'animexx-swal-popup',
      title: 'animexx-swal-title',
      htmlContainer: 'animexx-swal-html',
      confirmButton: 'animexx-swal-confirm',
      cancelButton: 'animexx-swal-cancel',
    },
  });
  return result.isConfirmed;
}

export async function showAlertModal(options: {
  title: string;
  text: string;
  icon?: 'success' | 'error' | 'warning' | 'info';
  confirmText?: string;
}): Promise<void> {
  const Swal = await loadSwal();
  await Swal.fire({
    icon: options.icon ?? 'info',
    title: options.title,
    text: options.text,
    confirmButtonText: options.confirmText ?? 'Mengerti',
    iconColor:
      options.icon === 'error'
        ? '#F43F5E'
        : options.icon === 'success'
        ? '#10B981'
        : '#F5B731',
    customClass: {
      popup: 'animexx-swal-popup',
      title: 'animexx-swal-title',
      htmlContainer: 'animexx-swal-html',
      confirmButton: 'animexx-swal-confirm',
    },
  });
}
