import { useEffect, useRef, useState } from 'react';
import { STATUSES } from '../api/client';

const empty = { company: '', role: '', location: '', status: 'applied', appliedDate: '', salary: '', jobUrl: '', notes: '' };
const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

export default function ApplicationForm({ initial, onSave, onClose }) {
  const ref = useRef(null);
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const isEdit = Boolean(initial?._id);

  useEffect(() => {
    setForm(initial ? { ...empty, ...initial, appliedDate: toDateInput(initial.appliedDate), salary: initial.salary ?? '' } : empty);
    setErrors({});
    setFormError('');
    const dlg = ref.current;
    if (!dlg.open) dlg.showModal();
  }, [initial]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setFormError('');
    const payload = { ...form, salary: form.salary === '' ? null : Number(form.salary), appliedDate: form.appliedDate || undefined };
    try {
      await onSave(payload);
    } catch (err) {
      if (err.errors?.length) setErrors(Object.fromEntries(err.errors.map((x) => [x.field, x.message])));
      else setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const field = (k, label, props = {}) => (
    <label className="field">
      <span>{label}</span>
      <input value={form[k]} onChange={set(k)} aria-invalid={Boolean(errors[k])} {...props} />
      {errors[k] && <small className="field-error">{errors[k]}</small>}
    </label>
  );

  return (
    <dialog ref={ref} className="dialog" onClose={onClose} onCancel={onClose}>
      <form onSubmit={submit} noValidate>
        <h2>{isEdit ? 'Edit application' : 'Add application'}</h2>
        <div className="grid">
          {field('company', 'Company', { required: true, maxLength: 100, autoFocus: true })}
          {field('role', 'Role', { required: true, maxLength: 100 })}
          {field('location', 'Location', { maxLength: 100 })}
          <label className="field">
            <span>Stage</span>
            <select value={form.status} onChange={set('status')}>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          {field('appliedDate', 'Applied on', { type: 'date' })}
          {field('salary', 'Expected salary', { type: 'number', min: 0 })}
        </div>
        {field('jobUrl', 'Job link', { type: 'url', placeholder: 'https://' })}
        <label className="field">
          <span>Notes</span>
          <textarea rows="3" maxLength={1000} value={form.notes} onChange={set('notes')} />
          {errors.notes && <small className="field-error">{errors.notes}</small>}
        </label>
        {formError && <p className="banner banner-error" role="alert">{formError}</p>}
        <div className="actions">
          <button type="button" className="btn" onClick={() => ref.current.close()}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add application'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
