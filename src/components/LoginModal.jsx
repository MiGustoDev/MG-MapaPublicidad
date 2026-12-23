import { useState } from 'react';
import { X, LogIn, Loader2, Eye, EyeOff } from 'lucide-react';

export function LoginModal({ isOpen, onClose, onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({ email: '', password: '' });
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleClose = () => {
    setFieldErrors({ email: '', password: '' });
    setErrorMsg('');
    setShowPassword(false);
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = { email: '', password: '' };
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      nextErrors.email = 'Ingresá tu email.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Ingresá un formato de email válido.';
    }

    if (!password) {
      nextErrors.password = 'Ingresá tu contraseña.';
    }

    if (nextErrors.email || nextErrors.password) {
      setFieldErrors(nextErrors);
      setErrorMsg('');
      return;
    }

    setFieldErrors({ email: '', password: '' });
    setErrorMsg('');
    setLoading(true);
    try {
      await onLogin(trimmedEmail, password);
      setEmail('');
      setPassword('');
      setShowPassword(false);
      onClose();
    } catch (err) {
      const msg = err?.message || '';
      if (msg.toLowerCase().includes('invalid login credentials')) {
        setErrorMsg('El email o la contraseña son incorrectos.');
      } else {
        setErrorMsg(msg || 'No se pudo iniciar sesión. Verificá los datos.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div
        className="modal-card gmap-login-card"
        style={{ maxWidth: 400 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <LogIn size={17} style={{ color: 'var(--brand)' }} />
            <h2 className="modal-title">Acceso equipo Mi Gusto</h2>
          </div>
          <button type="button" className="btn-icon" onClick={handleClose} aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="modal-body">
          <p style={{ fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.5 }}>
            Iniciá sesión con tu cuenta autorizada para crear, editar o eliminar puntos de publicidad.
          </p>

          <div className="form-group">
            <label className="form-label">
              Email <span className="required-star">*</span>
            </label>
            <input
              type="email"
              className={`form-input ${fieldErrors.email ? 'input-error' : ''}`}
              autoFocus
              placeholder="marketing@migusto.com.ar"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
                if (errorMsg) setErrorMsg('');
              }}
            />
            {fieldErrors.email && <span className="field-error-text">{fieldErrors.email}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">
              Contraseña <span className="required-star">*</span>
            </label>
            <div className="password-input-wrap">
              <input
                type={showPassword ? 'text' : 'password'}
                className={`form-input ${fieldErrors.password ? 'input-error' : ''}`}
                style={{ paddingRight: 38 }}
                placeholder="••••••••"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
                  if (errorMsg) setErrorMsg('');
                }}
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {fieldErrors.password && (
              <span className="field-error-text">{fieldErrors.password}</span>
            )}
          </div>

          {errorMsg && <div className="field-error-text">{errorMsg}</div>}

          <div className="modal-footer" style={{ margin: '6px -20px -16px' }}>
            <button type="submit" className="btn btn-primary btn-pill" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 size={14} className="spin" /> Ingresando...
                </>
              ) : (
                'Iniciar sesión'
              )}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-pill"
              onClick={handleClose}
              disabled={loading}
            >
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
