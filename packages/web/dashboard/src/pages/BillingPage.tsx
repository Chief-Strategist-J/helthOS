import { useState, useEffect } from 'react';
import { checkPermission, getCurrentRole } from '../utils/rbac';

interface Invoice {
  id: string;
  patient: string;
  date: string;
  amount: number;
  paid: number;
  status: string;
  services: string;
  insuranceCover: number;
  paymentMethod: string;
}

const INITIAL_INVOICES: Invoice[] = [
  { id: 'INV-001', patient: 'Sarah Johnson', date: 'Jun 13, 2026', amount: 1200, paid: 1200, status: 'Paid', services: 'Clinical Consultation ($200), Complete Blood Count Lab ($300), Amlodipine Prescription ($100), ICU Room stay charges ($600)', insuranceCover: 0, paymentMethod: 'Credit Card' },
  { id: 'INV-002', patient: 'Michael Chen', date: 'Jun 12, 2026', amount: 3400, paid: 0, status: 'Pending', services: 'Specialist Cardiology consult ($300), HbA1c Lab test ($100), Atorvastatin Prescription ($200), Cardiac Monitoring ICU room stay ($2800)', insuranceCover: 3000, paymentMethod: 'Pending Insurance' },
  { id: 'INV-003', patient: 'Emma Williams', date: 'Jun 13, 2026', amount: 8900, paid: 4000, status: 'Partial', services: 'Emergency Room triage ($500), Emergency appendectomy surgery fee ($5400), General Anesthesia ($1000), Post-op ward room stay ($2000)', insuranceCover: 4000, paymentMethod: 'Co-Pay POS Terminal' },
  { id: 'INV-004', patient: 'James Brown', date: 'Jun 11, 2026', amount: 2100, paid: 0, status: 'Overdue', services: 'Cardiology ECG monitoring workup ($500), Troponin I lab test ($200), Room stay recovery ward ($1400)', insuranceCover: 0, paymentMethod: 'None (Self Pay)' },
  { id: 'INV-005', patient: 'Robert Davis', date: 'Jun 10, 2026', amount: 560, paid: 560, status: 'Paid', services: 'General Consultation fee ($150), Spirometry diagnostic test ($300), Salbutamol Prescription inhaler ($110)', insuranceCover: 500, paymentMethod: 'Cash' },
  { id: 'INV-006', patient: 'Linda Martinez', date: 'Jun 9, 2026', amount: 1800, paid: 1800, status: 'Paid', services: 'Allergy panel skin test ($800), Outpatient consult ($200), Corticosteroid nebulizer treatment ($800)', insuranceCover: 1800, paymentMethod: 'Direct Insurance Payer Billing' },
];

const statusClass: Record<string, string> = {
  Paid: 'badge-green', Pending: 'badge-amber', Partial: 'badge-purple', Overdue: 'badge-red',
};

const fmt = (n: number) => `$${n.toLocaleString()}`;

declare global {
  interface Window {
    healthos_invoices?: Invoice[];
  }
}

export function BillingPage() {
  const [activeRole, setActiveRole] = useState(getCurrentRole());

  useEffect(() => {
    const handleRoleUpdate = () => {
      setActiveRole(getCurrentRole());
    };
    window.addEventListener('healthos-permissions-update', handleRoleUpdate);
    return () => window.removeEventListener('healthos-permissions-update', handleRoleUpdate);
  }, []);

  const canRead = checkPermission('Billing & Invoices', 'read');
  const canWrite = checkPermission('Billing & Invoices', 'write');

  const [invoices, setInvoices] = useState<Invoice[]>(() => {
    if (!window.healthos_invoices) {
      window.healthos_invoices = INITIAL_INVOICES;
    }
    return window.healthos_invoices;
  });

  useEffect(() => {
    // Fetch from real backend microservice on mount
    fetch('http://localhost:3007/api/v1/invoices')
      .then(res => res.json())
      .then(data => {
        const list = Array.isArray(data) ? data : data.data;
        if (Array.isArray(list) && list.length > 0) {
          const mapped = list.map((inv: any) => ({
            id: inv.id || `INV-${Math.random().toString(36).substr(2, 3).toUpperCase()}`,
            patient: inv.patientName || inv.patient || 'Unknown',
            date: inv.date || 'Jun 13, 2026',
            amount: inv.amount || 100,
            paid: inv.paid || 0,
            status: inv.status || 'Pending',
            services: inv.services || 'General Consultation',
            insuranceCover: inv.insuranceCover || 0,
            paymentMethod: inv.paymentMethod || 'Cash',
          }));
          window.healthos_invoices = mapped;
          setInvoices(mapped);
        }
      })
      .catch(() => {
        // Safe fallback to INITIAL_INVOICES already set in state
      });

    const handleSync = () => {
      if (window.healthos_invoices) {
        setInvoices(window.healthos_invoices);
      }
    };
    window.addEventListener('healthos-invoices-update', handleSync);
    return () => window.removeEventListener('healthos-invoices-update', handleSync);
  }, []);

  const updateInvoices = (newInvoices: Invoice[]) => {
    window.healthos_invoices = newInvoices;
    setInvoices(newInvoices);
    window.dispatchEvent(new Event('healthos-invoices-update'));
  };
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [showModal, setShowModal] = useState(false);

  // Sorting state
  const [sortField, setSortField] = useState<keyof Invoice | 'balance'>('id');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Form states
  const [patient, setPatient] = useState('');
  const [amount, setAmount] = useState('');
  const [paid, setPaid] = useState('');
  const [status, setStatus] = useState('Pending');
  const [services, setServices] = useState('');
  const [insuranceCover, setInsuranceCover] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');

  // Edit states
  const [isEditing, setIsEditing] = useState(false);
  const [editPatient, setEditPatient] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editPaid, setEditPaid] = useState('');
  const [editStatus, setEditStatus] = useState('Pending');
  const [editServices, setEditServices] = useState('');
  const [editInsuranceCover, setEditInsuranceCover] = useState('');
  const [editPaymentMethod, setEditPaymentMethod] = useState('Cash');

  const total = invoices.reduce((s, i) => s + i.amount, 0);
  const collected = invoices.reduce((s, i) => s + i.paid, 0);
  const pending = total - collected;

  const handleSort = (field: keyof Invoice | 'balance') => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const getSortIcon = (field: keyof Invoice | 'balance') => {
    if (sortField !== field) return ' ↕';
    return sortOrder === 'asc' ? ' ▲' : ' ▼';
  };

  // Filter & Sort invoices
  const processedInvoices = invoices
    .filter(inv => {
      const matchSearch = inv.patient.toLowerCase().includes(search.toLowerCase()) ||
        inv.id.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === 'All' || inv.status === statusFilter;
      return matchSearch && matchStatus;
    })
    .sort((a, b) => {
      let aVal: any = sortField === 'balance' ? (a.amount - a.paid) : a[sortField];
      let bVal: any = sortField === 'balance' ? (b.amount - b.paid) : b[sortField];

      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = (bVal as string).toLowerCase();
      }

      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient || !amount) return;

    const amtNum = parseFloat(amount);
    const paidNum = parseFloat(paid || '0');
    const insNum = parseFloat(insuranceCover || '0');

    const newInvoice: Invoice = {
      id: `INV-00${invoices.length + 1}`,
      patient,
      date: 'Jun 13, 2026',
      amount: amtNum,
      paid: paidNum,
      status: paidNum === amtNum ? 'Paid' : paidNum > 0 ? 'Partial' : status,
      services: services || 'Routine Consult and Hospital Workup',
      insuranceCover: insNum,
      paymentMethod,
    };

    updateInvoices([newInvoice, ...invoices]);
    setPatient('');
    setAmount('');
    setPaid('');
    setStatus('Pending');
    setServices('');
    setInsuranceCover('');
    setPaymentMethod('Cash');
    setShowModal(false);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;

    const amtNum = parseFloat(editAmount);
    const paidNum = parseFloat(editPaid || '0');
    const insNum = parseFloat(editInsuranceCover || '0');

    const updatedInvoice: Invoice = {
      ...selectedInvoice,
      patient: editPatient,
      amount: amtNum,
      paid: paidNum,
      status: paidNum === amtNum ? 'Paid' : paidNum > 0 ? 'Partial' : editStatus,
      services: editServices,
      insuranceCover: insNum,
      paymentMethod: editPaymentMethod,
    };

    updateInvoices(invoices.map(i => i.id === selectedInvoice.id ? updatedInvoice : i));
    setSelectedInvoice(updatedInvoice);
    setIsEditing(false);
  };

  const startEditing = () => {
    if (!selectedInvoice) return;
    setEditPatient(selectedInvoice.patient);
    setEditAmount(selectedInvoice.amount.toString());
    setEditPaid(selectedInvoice.paid.toString());
    setEditStatus(selectedInvoice.status);
    setEditServices(selectedInvoice.services);
    setEditInsuranceCover(selectedInvoice.insuranceCover.toString());
    setEditPaymentMethod(selectedInvoice.paymentMethod);
    setIsEditing(true);
  };

  // Read permission enforcement
  if (!canRead) {
    return (
      <div className="card animate-fade-in" style={{ padding: 40, textAlign: 'center', color: 'var(--accent-red)' }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🔒</div>
        <h2>Access Denied</h2>
        <p style={{ marginTop: 10 }}>Your active role (<strong>{activeRole}</strong>) does not have READ permissions for Billing & Invoices.</p>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>Please switch roles in the top header selector to Platform Admin or Cashier.</p>
      </div>
    );
  }

  // Render Full-Page Details if selectedInvoice is set
  if (selectedInvoice) {
    return (
      <div className="animate-fade-in">
        <div style={{ marginBottom: 16, display: 'flex', gap: 12 }}>
          <button className="btn btn-ghost" onClick={() => { setSelectedInvoice(null); setIsEditing(false); }} style={{ padding: '6px 12px', fontSize: 13 }}>
            ← Back to Invoices
          </button>
          {!isEditing && canWrite && (
            <button className="btn btn-primary" onClick={startEditing} style={{ padding: '6px 12px', fontSize: 13, marginLeft: 'auto' }}>
              ✏️ Edit Invoice Details
            </button>
          )}
        </div>

        <div className="page-header" style={{ marginBottom: 20 }}>
          <div>
            <h1>💳 Invoice Statement: {selectedInvoice.id}</h1>
            <p className="page-subtitle">{isEditing ? 'Editing billing parameters and collections' : 'Reconciliation statement and payment receipt overview'}</p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24 }}>
          {/* Main Info */}
          {isEditing ? (
            <form onSubmit={handleEditSubmit} className="card">
              <div className="card-header">
                <span className="card-title">Edit Invoice Specifications</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 12 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="edit-bill-patient">Patient Name</label>
                  <input
                    id="edit-bill-patient"
                    className="form-input"
                    value={editPatient}
                    onChange={e => setEditPatient(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="edit-bill-amount">Total Amount Billed ($)</label>
                  <input
                    id="edit-bill-amount"
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={editAmount}
                    onChange={e => setEditAmount(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="edit-bill-paid">Total Paid to Date ($)</label>
                  <input
                    id="edit-bill-paid"
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={editPaid}
                    onChange={e => setEditPaid(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="edit-bill-insurance">Insurance Covered Portion ($)</label>
                  <input
                    id="edit-bill-insurance"
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={editInsuranceCover}
                    onChange={e => setEditInsuranceCover(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="edit-bill-status">Invoice Status</label>
                  <select
                    id="edit-bill-status"
                    className="form-input"
                    value={editStatus}
                    onChange={e => setEditStatus(e.target.value as any)}
                  >
                    <option value="Paid">Paid</option>
                    <option value="Partial">Partial</option>
                    <option value="Pending">Pending</option>
                    <option value="Overdue">Overdue</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="edit-bill-method">Payment Method</label>
                  <select
                    id="edit-bill-method"
                    className="form-input"
                    value={editPaymentMethod}
                    onChange={e => setEditPaymentMethod(e.target.value)}
                  >
                    <option value="Cash">Cash</option>
                    <option value="Credit Card">Credit Card</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Insurance Claim">Insurance Claim</option>
                  </select>
                </div>
              </div>

              <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '20px 0' }} />
              
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-bill-services">Services Summary Description (comma separated, e.g. Consult ($50))</label>
                <input
                  id="edit-bill-services"
                  className="form-input"
                  value={editServices}
                  onChange={e => setEditServices(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 24 }}>
                <button type="button" className="btn btn-ghost" onClick={() => setIsEditing(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          ) : (
            <div className="card">
              <div className="card-header">
                <span className="card-title">Invoice Specifications</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginTop: 12 }}>
                <div className="info-item">
                  <div className="info-label">Patient Name</div>
                  <div className="info-value">{selectedInvoice.patient}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Invoice Date</div>
                  <div className="info-value">{selectedInvoice.date}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Total Amount Billed</div>
                  <div className="info-value" style={{ fontWeight: 600, fontSize: 15, color: 'var(--text-primary)' }}>{fmt(selectedInvoice.amount)}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Total Paid to Date</div>
                  <div className="info-value" style={{ color: 'var(--accent-green)', fontWeight: 600, fontSize: 15 }}>{fmt(selectedInvoice.paid)}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Outstanding Balance</div>
                  <div className="info-value" style={{ color: 'var(--accent-red)', fontWeight: 600, fontSize: 15 }}>{fmt(selectedInvoice.amount - selectedInvoice.paid)}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Invoice Status</div>
                  <div className="info-value"><span className={`badge ${statusClass[selectedInvoice.status]}`}>{selectedInvoice.status}</span></div>
                </div>
                <div className="info-item">
                  <div className="info-label">Insurance Covered Portion</div>
                  <div className="info-value">{fmt(selectedInvoice.insuranceCover)}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Reconciliation Method</div>
                  <div className="info-value">{selectedInvoice.paymentMethod}</div>
                </div>
              </div>

              <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '20px 0' }} />
              <div>
                <div className="info-label" style={{ marginBottom: 6 }}>Itemized Services & Quantities</div>
                <div style={{ fontSize: 13, background: 'rgba(255,255,255,0.02)', padding: 16, borderRadius: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {selectedInvoice.services.split(', ').map((svc, idx) => (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: idx < selectedInvoice.services.split(', ').length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none', paddingBottom: 6 }}>
                      <span>{svc.split(' ($')[0]}</span>
                      <span style={{ fontWeight: 600 }}>${svc.split(' ($')[1]?.replace(')', '') || '0'}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Quick billing print actions */}
          <div className="card" style={{ height: 'fit-content' }}>
            <div className="card-header">
              <span className="card-title">Statement Print</span>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>Export invoice ledger as structured PDF or send receipt to patient phone.</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button className="btn btn-primary" onClick={() => window.print()} style={{ width: '100%' }}>
                🖨️ Print / Save PDF
              </button>
              <button
                className="btn btn-ghost"
                onClick={() => {
                  window.open(`http://localhost:3007/api/v1/invoices/${selectedInvoice.id}/pdf`, '_blank');
                }}
                style={{ width: '100%', border: '1px solid var(--border)' }}
              >
                📄 Fetch Backend Generated PDF
              </button>
              <button className="btn" style={{ width: '100%' }}>
                📱 Send SMS Receipt Link
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Billing & Invoices</h1>
          <p className="page-subtitle">{invoices.length} invoices this month</p>
        </div>
        {canWrite && (
          <button id="btn-new-invoice" className="btn btn-primary" onClick={() => setShowModal(true)}>
            + New Invoice
          </button>
        )}
      </div>

      <div className="stats-grid">
        <div className="stat-card green">
          <div className="stat-icon green">💰</div>
          <div className="stat-label">Total Billed</div>
          <div className="stat-value">{fmt(total)}</div>
          <div className="stat-change up">This month</div>
        </div>
        <div className="stat-card cyan">
          <div className="stat-icon cyan">✅</div>
          <div className="stat-label">Collected</div>
          <div className="stat-value">{fmt(collected)}</div>
          <div className="stat-change up">↑ {total > 0 ? Math.round(collected / total * 100) : 0}% collection rate</div>
        </div>
        <div className="stat-card amber">
          <div className="stat-icon amber">⏳</div>
          <div className="stat-label">Outstanding</div>
          <div className="stat-value">{fmt(pending)}</div>
          <div className="stat-change down">Needs follow-up</div>
        </div>
        <div className="stat-card purple">
          <div className="stat-icon purple">⚠️</div>
          <div className="stat-label">Overdue</div>
          <div className="stat-value">{invoices.filter(i => i.status === 'Overdue').length}</div>
          <div className="stat-change down">Action required</div>
        </div>
      </div>

      <div className="full-card" style={{ marginTop: 24 }}>
        <div className="card-header" style={{ justifyContent: 'flex-end', gap: 12 }}>
          <select
            id="status-filter"
            className="form-input"
            style={{ width: 160, padding: '6px 12px', height: 'auto', marginBottom: 0 }}
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
            <option value="Partial">Partial</option>
            <option value="Overdue">Overdue</option>
          </select>
          <input
            id="billing-search"
            className="form-input"
            style={{ width: 220, padding: '6px 12px' }}
            placeholder="Search invoices…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th onClick={() => handleSort('id')} style={{ cursor: 'pointer', userSelect: 'none' }}>Invoice ID{getSortIcon('id')}</th>
              <th onClick={() => handleSort('patient')} style={{ cursor: 'pointer', userSelect: 'none' }}>Patient{getSortIcon('patient')}</th>
              <th onClick={() => handleSort('date')} style={{ cursor: 'pointer', userSelect: 'none' }}>Date{getSortIcon('date')}</th>
              <th onClick={() => handleSort('amount')} style={{ cursor: 'pointer', userSelect: 'none' }}>Amount{getSortIcon('amount')}</th>
              <th onClick={() => handleSort('paid')} style={{ cursor: 'pointer', userSelect: 'none' }}>Paid{getSortIcon('paid')}</th>
              <th onClick={() => handleSort('balance')} style={{ cursor: 'pointer', userSelect: 'none' }}>Balance{getSortIcon('balance')}</th>
              <th onClick={() => handleSort('status')} style={{ cursor: 'pointer', userSelect: 'none' }}>Status{getSortIcon('status')}</th>
            </tr>
          </thead>
          <tbody>
            {processedInvoices.map(inv => (
              <tr key={inv.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedInvoice(inv)}>
                <td style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>{inv.id}</td>
                <td>
                  <div className="patient-cell">
                    <div className="avatar-sm">{inv.patient.split(' ').map(n => n[0]).join('')}</div>
                    {inv.patient}
                  </div>
                </td>
                <td>{inv.date}</td>
                <td style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{fmt(inv.amount)}</td>
                <td style={{ color: 'var(--accent-green)' }}>{fmt(inv.paid)}</td>
                <td style={{ color: inv.amount - inv.paid > 0 ? 'var(--accent-red)' : 'var(--text-muted)' }}>
                  {fmt(inv.amount - inv.paid)}
                </td>
                <td><span className={`badge ${statusClass[inv.status]}`}>{inv.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* New Invoice Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-container" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">💳 Create New Invoice</span>
              <span className="modal-close" onClick={() => setShowModal(false)}>&times;</span>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="billing-patient-input">Patient Name</label>
                  <input
                    id="billing-patient-input"
                    className="form-input"
                    placeholder="e.g. Michael Chen"
                    value={patient}
                    onChange={e => setPatient(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="billing-services-input">Billed Items (Comma Separated + Price)</label>
                  <input
                    id="billing-services-input"
                    className="form-input"
                    placeholder="e.g. Consult ($200), Labs ($300)"
                    value={services}
                    onChange={e => setServices(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="billing-amount-input">Total Billed Amount ($)</label>
                  <input
                    id="billing-amount-input"
                    type="number"
                    min="0"
                    className="form-input"
                    placeholder="e.g. 500"
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="billing-paid-input">Initial Payment ($)</label>
                  <input
                    id="billing-paid-input"
                    type="number"
                    min="0"
                    className="form-input"
                    placeholder="e.g. 200"
                    value={paid}
                    onChange={e => setPaid(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="billing-insurance-input">Insurance Contribution ($)</label>
                  <input
                    id="billing-insurance-input"
                    type="number"
                    min="0"
                    className="form-input"
                    placeholder="e.g. 100"
                    value={insuranceCover}
                    onChange={e => setInsuranceCover(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="billing-method-input">Payment Mode</label>
                  <select
                    id="billing-method-input"
                    className="form-input"
                    value={paymentMethod}
                    onChange={e => setPaymentMethod(e.target.value)}
                  >
                    <option value="Cash">Cash</option>
                    <option value="Credit Card">Credit Card</option>
                    <option value="POS Terminal">POS Debit Card</option>
                    <option value="Insurance Claim">Insurance Payer Claim</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="billing-status-input">Status</label>
                  <select
                    id="billing-status-input"
                    className="form-input"
                    value={status}
                    onChange={e => setStatus(e.target.value)}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Overdue">Overdue</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setShowModal(false)}>Cancel</button>
                <button id="btn-save-new-invoice-btn" type="submit" className="btn btn-primary">Create Invoice</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
