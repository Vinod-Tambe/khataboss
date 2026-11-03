import Swal from 'sweetalert2';

function isAppDarkTheme() {
  const root = document.documentElement;
  return (
    root.getAttribute('data-bs-theme') === 'dark' ||
    root.getAttribute('data-theme') === 'dark' ||
    root.getAttribute('data-theme') === 'brand-dark'
  );
}

/**
 * Themed confirmation dialog (SweetAlert2).
 * @param {string} message - Body text
 * @param {object} [options]
 * @param {string} [options.title]
 * @param {string} [options.confirmButtonText]
 * @param {string} [options.cancelButtonText]
 * @param {string} [options.icon]
 * @param {string} [options.confirmButtonClass]
 * @param {string} [options.cancelButtonClass]
 * @returns {Promise<boolean>}
 */
export function ConfirmAlert(message, options = {}) {
  const isDark = isAppDarkTheme();
  const {
    title = 'Are you sure?',
    confirmButtonText = 'Continue',
    cancelButtonText = 'Cancel',
    icon = 'warning',
    confirmButtonClass = 'btn btn-primary btn-hover px-4',
    cancelButtonClass = 'btn btn-danger btn-hover ms-2 px-4',
  } = options;

  return Swal.fire({
    title,
    text: message,
    icon,
    showCancelButton: true,
    reverseButtons: true,
    focusCancel: true,
    background: isDark ? '#2d2d44' : '#fff',
    color: isDark ? '#f8f9fa' : '#545454',
    customClass: {
      popup: 'confirm-alert-popup',
      title: 'confirm-alert-title',
      htmlContainer: 'confirm-alert-text',
      confirmButton: confirmButtonClass,
      cancelButton: cancelButtonClass,
    },
    buttonsStyling: false,
    confirmButtonText,
    cancelButtonText,
  }).then((result) => result.isConfirmed);
}
