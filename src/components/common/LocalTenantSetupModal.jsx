import React, { useState } from 'react';
import { Modal, Button, Spinner } from 'react-bootstrap';
import { toast } from 'react-hot-toast';
import { provisionLocalTenant } from '../../api/authApi';

const LocalTenantSetupModal = ({ show, onComplete }) => {
  const [running, setRunning] = useState(false);
  const [steps, setSteps] = useState([]);
  const [error, setError] = useState('');

  const handleStart = async () => {
    if (running) return;
    setRunning(true);
    setError('');
    setSteps([{ message: 'Starting local setup…', done: true }]);

    try {
      const result = await provisionLocalTenant();
      const completed = result?.steps || [];
      setSteps(completed.length ? completed : [{ message: 'Setup complete.', done: true }]);
      toast.success('Local database is ready.');
      if (result?.user && onComplete) {
        onComplete(result.user);
      }
    } catch (err) {
      setError(err.message || 'Setup failed.');
      toast.error(err.message || 'Setup failed.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <Modal
      show={show}
      centered
      backdrop="static"
      keyboard={false}
      enforceFocus
      style={{ zIndex: 20000 }}
      className="local-tenant-setup-modal"
    >
      <Modal.Header className="border-0 pb-0">
        <Modal.Title className="h5 fw-bold mb-0">
          <i className="bi bi-database-gear me-2 text-primary" aria-hidden="true" />
          Set up KhataBoss on this computer
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p className="text-muted mb-3">
          Your account is registered, but this PC does not have your business database yet. Start
          setup once to create it locally. This may take a minute.
        </p>

        {steps.length > 0 && (
          <ul className="list-unstyled small mb-3 local-tenant-setup-modal__steps">
            {steps.map((step, index) => (
              <li key={`${step.message}-${index}`} className="d-flex align-items-start gap-2 mb-2">
                <i className="bi bi-check-circle-fill text-success mt-1" aria-hidden="true" />
                <span>{step.message}</span>
              </li>
            ))}
          </ul>
        )}

        {running && (
          <div className="d-flex align-items-center gap-2 text-primary small mb-2">
            <Spinner animation="border" size="sm" role="status" />
            <span>Please wait…</span>
          </div>
        )}

        {error ? (
          <div className="alert alert-danger py-2 small mb-0" role="alert">
            {error}
          </div>
        ) : null}
      </Modal.Body>
      <Modal.Footer className="border-0 pt-0">
        <Button
          variant="primary"
          className="fw-semibold px-4"
          onClick={handleStart}
          disabled={running}
        >
          {running ? 'Setting up…' : 'Start setup'}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default LocalTenantSetupModal;
