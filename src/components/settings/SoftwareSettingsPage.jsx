import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  FiAlertTriangle,
  FiDatabase,
  FiDownload,
  FiInfo,
  FiRefreshCw,
} from 'react-icons/fi';
import { toast } from 'react-hot-toast';
import { isOwner } from '../../utils/permissions';
import { canUseLocalSoftwareDbTools } from '../../utils/localTenantSetup';
import {
  applyLocalTenantMigration,
  applyLocalTenantSeeds,
} from '../../api/authApi';
import { ConfirmAlert } from '../common/ConfirmAlert';
import '../../css/SoftwareSettings.css';

const formatTenantDbResult = (data) => {
  if (!data) return '';
  const lines = [];
  if (Array.isArray(data.steps)) {
    data.steps.forEach((step) => {
      if (typeof step === 'string') {
        lines.push(step);
      } else if (step?.label) {
        const mark = step.ok === false ? '✗' : '✓';
        lines.push(`${mark} ${step.label}${step.detail ? `: ${step.detail}` : ''}`);
      }
    });
  }
  if (Array.isArray(data.warnings)) {
    data.warnings.forEach((w) => {
      lines.push(`⚠ ${w.label}: ${w.error}`);
    });
  }
  return lines.join('\n');
};

const SoftwareSettingsPage = () => {
  const user = useSelector((state) => state.auth.user);
  const [applyingMigration, setApplyingMigration] = useState(false);
  const [applyingSeeds, setApplyingSeeds] = useState(false);
  const [log, setLog] = useState('');

  if (!isOwner(user) || !canUseLocalSoftwareDbTools(user)) {
    return <Navigate to="/home" replace />;
  }

  const dbName = user.own_db || '—';
  const busy = applyingMigration || applyingSeeds;

  const handleApplyMigration = async () => {
    if (busy) return;
    const ok = await ConfirmAlert(
      `This updates tables and columns on "${dbName}" to match the current app version. Some schema changes can affect existing data.`,
      {
        title: 'Apply migration?',
        confirmButtonText: 'Yes, apply migration',
        cancelButtonText: 'Cancel',
        confirmButtonClass: 'btn btn-software-migration px-4',
        cancelButtonClass: 'btn btn-outline-secondary ms-2 px-4',
      }
    );
    if (!ok) return;

    try {
      setApplyingMigration(true);
      setLog('');
      const res = await applyLocalTenantMigration();
      setLog(formatTenantDbResult(res.data));
      toast.success(res.message || 'Local migration completed.');
    } catch (error) {
      toast.error(error.message || 'Local migration failed');
    } finally {
      setApplyingMigration(false);
    }
  };

  const handleApplySeeds = async () => {
    if (busy) return;
    const ok = await ConfirmAlert(
      `This refreshes permissions, templates, income accounts, and serial numbers on "${dbName}". Safe to run again after app updates.`,
      {
        title: 'Apply seeds?',
        confirmButtonText: 'Yes, apply seeds',
        cancelButtonText: 'Cancel',
        icon: 'question',
        confirmButtonClass: 'btn btn-software-seeds px-4',
        cancelButtonClass: 'btn btn-outline-secondary ms-2 px-4',
      }
    );
    if (!ok) return;

    try {
      setApplyingSeeds(true);
      setLog('');
      const res = await applyLocalTenantSeeds();
      setLog(formatTenantDbResult(res.data));
      if (res.data?.warnings?.length) {
        toast(res.message || 'Seeds finished with warnings.', { icon: '⚠️' });
      } else {
        toast.success(res.message || 'Local seeds applied.');
      }
    } catch (error) {
      toast.error(error.message || 'Local seeds failed');
    } finally {
      setApplyingSeeds(false);
    }
  };

  return (
    <div className="software-settings-page">
      <div className="card p-4 shadow-sm border-0 border-md-1 border-secondary software-settings-header-card mb-4">
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
          <div className="d-flex align-items-start gap-2">
            <span className="software-settings-form-icon d-inline-flex align-items-center justify-content-center">
              <FiDatabase size={20} />
            </span>
            <div>
              <h4 className="card-title fw-bold mb-0">Software settings</h4>
              <p className="text-muted mb-0 small mt-1">
                Update your local KhataBoss database on this PC after installing a new app version.
              </p>
            </div>
          </div>

          <div className="software-settings-db-pill">
            <FiDatabase size={16} className="software-settings-db-pill__icon" />
            <div>
              <div className="small text-muted mb-0">Local database</div>
              <div className="software-settings-db-pill__code">{dbName}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="software-settings-note mb-4">
        <FiInfo size={18} className="flex-shrink-0 mt-1" />
        <span>
          These tools run on <strong>this computer only</strong>. Use them after you update KhataBoss
          locally. Online owners get database maintenance from the super-admin portal instead.
        </span>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-12 col-lg-6">
          <div className="card h-100 p-4 shadow-sm border-0 border-md-1 border-secondary software-settings-action-card d-flex flex-column">
            <div className="d-flex align-items-center gap-2 mb-3">
              <span className="software-settings-step-badge">1</span>
              <span className="software-settings-action-icon software-settings-action-icon--migration d-inline-flex align-items-center justify-content-center">
                <FiRefreshCw size={18} />
              </span>
              <h5 className="fw-bold mb-0">Apply migration</h5>
            </div>

            <p className="text-muted mb-3">
              Sync your local database structure with the latest app schema (Prisma db push).
            </p>

            <ul className="software-settings-points mb-3">
              <li>Run after every KhataBoss version upgrade</li>
              <li>Adds or updates tables and columns</li>
              <li>May take one to two minutes</li>
            </ul>

            <div className="software-settings-warning mb-4">
              <FiAlertTriangle size={18} className="flex-shrink-0" />
              <span>
                Some schema changes can affect existing data. Take a backup from{' '}
                <strong>Settings → Backup</strong> before migrating if you are unsure.
              </span>
            </div>

            <div className="mt-auto">
              <button
                type="button"
                className="btn btn-software-migration w-100"
                onClick={handleApplyMigration}
                disabled={busy}
              >
                {applyingMigration ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" />
                    Applying migration…
                  </>
                ) : (
                  <>
                    <FiRefreshCw className="me-2" />
                    Apply migration
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-6">
          <div className="card h-100 p-4 shadow-sm border-0 border-md-1 border-secondary software-settings-action-card d-flex flex-column">
            <div className="d-flex align-items-center gap-2 mb-3">
              <span className="software-settings-step-badge">2</span>
              <span className="software-settings-action-icon software-settings-action-icon--seeds d-inline-flex align-items-center justify-content-center">
                <FiDownload size={18} />
              </span>
              <h5 className="fw-bold mb-0">Apply seeds</h5>
            </div>

            <p className="text-muted mb-3">
              Refresh default data in your local database. Safe to run multiple times.
            </p>

            <ul className="software-settings-points mb-4">
              <li>Permission catalog for staff roles</li>
              <li>Message, form, and agreement templates</li>
              <li>Income accounts and serial numbers</li>
              <li>Run after migration when templates change</li>
            </ul>

            <div className="mt-auto">
              <button
                type="button"
                className="btn btn-software-seeds w-100"
                onClick={handleApplySeeds}
                disabled={busy}
              >
                {applyingSeeds ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" />
                    Applying seeds…
                  </>
                ) : (
                  <>
                    <FiDownload className="me-2" />
                    Apply seeds
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {log ? (
        <div className="card p-4 shadow-sm border-0 border-md-1 border-secondary software-settings-log-card">
          <h6 className="fw-bold mb-2">Last run log</h6>
          <pre className="software-settings-log">{log}</pre>
        </div>
      ) : null}
    </div>
  );
};

export default SoftwareSettingsPage;
