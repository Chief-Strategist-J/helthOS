import { useState, useEffect } from 'react';
import { checkPermission, getCurrentRole } from '../utils/rbac';

interface Prescription {
  id: string;
  patient: string;
  drug: string;
  qty: number;
  doctor: string;
  date: string;
  status: 'Dispensed' | 'Pending' | 'Cancelled';
  instructions: string;
  refills: number;
}

interface DrugInventory {
  drug: string;
  stock: number;
  unit: string;
  threshold: number;
  status: 'In Stock' | 'Low Stock' | 'Critical';
  location: string;
  batch: string;
  expiry: string;
}

const INITIAL_PRESCRIPTIONS: Prescription[] = [
  { id: 'RX-001', patient: 'Sarah Johnson', drug: 'Amlodipine 5mg', qty: 30, doctor: 'Dr. Smith', date: 'Jun 13, 2026', status: 'Dispensed', instructions: 'Take 1 tablet daily in the morning.', refills: 2 },
  { id: 'RX-002', patient: 'Michael Chen', drug: 'Metformin 850mg', qty: 60, doctor: 'Dr. Lee', date: 'Jun 12, 2026', status: 'Pending', instructions: 'Take 1 tablet twice daily with meals.', refills: 3 },
  { id: 'RX-003', patient: 'James Brown', drug: 'Bisoprolol 5mg', qty: 30, doctor: 'Dr. Lee', date: 'Jun 11, 2026', status: 'Dispensed', instructions: 'Take 1 tablet daily after food.', refills: 0 },
  { id: 'RX-004', patient: 'Grace Kim', drug: 'Ibuprofen 400mg', qty: 20, doctor: 'Dr. Adams', date: 'Jun 10, 2026', status: 'Pending', instructions: 'Take 1 tablet every 8 hours as needed for pain.', refills: 1 },
  { id: 'RX-005', patient: 'Robert Davis', drug: 'Salbutamol Inhaler', qty: 1, doctor: 'Dr. Park', date: 'Jun 9, 2026', status: 'Dispensed', instructions: '2 puffs every 4 hours as needed for wheezing.', refills: 5 },
];

const INITIAL_INVENTORY: DrugInventory[] = [
  { drug: 'Paracetamol 500mg', stock: 1200, unit: 'Tablets', threshold: 200, status: 'In Stock', location: 'Shelf A-4', batch: 'PRC-9922', expiry: '2028-04-12' },
  { drug: 'Amoxicillin 250mg', stock: 45, unit: 'Capsules', threshold: 100, status: 'Low Stock', location: 'Fridge B-2', batch: 'AMX-0048', expiry: '2027-01-18' },
  { drug: 'Metformin 850mg', stock: 380, unit: 'Tablets', threshold: 100, status: 'In Stock', location: 'Shelf C-1', batch: 'MTF-1102', expiry: '2027-11-20' },
  { drug: 'Amlodipine 5mg', stock: 12, unit: 'Tablets', threshold: 50, status: 'Critical', location: 'Shelf A-2', batch: 'ALD-8839', expiry: '2026-09-05' },
  { drug: 'Atorvastatin 20mg', stock: 220, unit: 'Tablets', threshold: 100, status: 'In Stock', location: 'Shelf D-3', batch: 'ATV-3940', expiry: '2027-08-30' },
];

const rxStatusClass: Record<string, string> = {
  Dispensed: 'badge-green', Pending: 'badge-amber', Cancelled: 'badge-red',
};

const invStatusClass: Record<string, string> = {
  'In Stock': 'badge-green', 'Low Stock': 'badge-amber', Critical: 'badge-red',
};

export function PharmacyPage() {
  const [activeRole, setActiveRole] = useState(getCurrentRole());

  useEffect(() => {
    const handleRoleUpdate = () => {
      setActiveRole(getCurrentRole());
    };
    window.addEventListener('healthos-permissions-update', handleRoleUpdate);
    return () => window.removeEventListener('healthos-permissions-update', handleRoleUpdate);
  }, []);

  const canRead = checkPermission('Pharmacy & Prescriptions', 'read');
  const canWrite = checkPermission('Pharmacy & Prescriptions', 'write');

  const [prescriptions, setPrescriptions] = useState<Prescription[]>(INITIAL_PRESCRIPTIONS);
  const [inventory, setInventory] = useState<DrugInventory[]>(INITIAL_INVENTORY);

  useEffect(() => {
    // Fetch dispensing queue from backend microservice (Port 3008)
    fetch('http://localhost:3008/api/v1/dispensing/queue')
      .then(res => res.json())
      .then(data => {
        const list = Array.isArray(data) ? data : data.data;
        if (Array.isArray(list) && list.length > 0) {
          const mapped = list.map((rx: any) => ({
            id: rx.id || `RX-${Math.random().toString(36).substr(2, 3).toUpperCase()}`,
            patient: rx.patientName || rx.patient || 'Unknown',
            drug: rx.drugName || rx.drug || 'Paracetamol 500mg',
            qty: rx.quantity || rx.qty || 10,
            doctor: rx.doctorName || rx.doctor || 'Dr. Smith',
            date: rx.date || 'Jun 13, 2026',
            status: rx.status || 'Pending',
            instructions: rx.instructions || 'None',
            refills: rx.refills || 0,
          }));
          setPrescriptions(mapped);
        }
      })
      .catch(() => {});

    // Fetch stock catalog from backend microservice (Port 3008)
    fetch('http://localhost:3008/api/v1/stock')
      .then(res => res.json())
      .then(data => {
        const list = Array.isArray(data) ? data : data.data;
        if (Array.isArray(list) && list.length > 0) {
          const mapped = list.map((item: any) => ({
            drug: item.name || item.drug || 'Unknown',
            stock: item.quantity || item.stock || 0,
            unit: item.unit || 'Tablets',
            threshold: item.minThreshold || item.threshold || 50,
            status: item.status || 'In Stock',
            location: item.location || 'Shelf A-1',
            batch: item.batchNumber || item.batch || 'Batch-123',
            expiry: item.expiryDate || item.expiry || '2027-12-31',
          }));
          setInventory(mapped);
        }
      })
      .catch(() => {});
  }, []);

  const [selectedPrescription, setSelectedPrescription] = useState<Prescription | null>(null);
  const [selectedInventory, setSelectedInventory] = useState<DrugInventory | null>(null);
  const [showModal, setShowModal] = useState(false);

  // Search and filter states
  const [rxSearch, setRxSearch] = useState('');
  const [invSearch, setInvSearch] = useState('');
  const [rxStatusFilter, setRxStatusFilter] = useState('All');
  const [invStatusFilter, setInvStatusFilter] = useState('All');

  // Sorting state for Prescriptions
  const [rxSortField, setRxSortField] = useState<keyof Prescription>('id');
  const [rxSortOrder, setRxSortOrder] = useState<'asc' | 'desc'>('asc');

  // Sorting state for Inventory
  const [invSortField, setInvSortField] = useState<keyof DrugInventory>('drug');
  const [invSortOrder, setInvSortOrder] = useState<'asc' | 'desc'>('asc');

  // Form states
  const [patient, setPatient] = useState('');
  const [selectedDrug, setSelectedDrug] = useState(INITIAL_INVENTORY[0].drug);
  const [qty, setQty] = useState('10');
  const [doctor, setDoctor] = useState('Dr. Smith');
  const [status, setStatus] = useState<'Pending' | 'Dispensed'>('Pending');
  const [instructions, setInstructions] = useState('');
  const [refills, setRefills] = useState('0');

  // Edit Prescription States
  const [isEditingRx, setIsEditingRx] = useState(false);
  const [editRxPatient, setEditRxPatient] = useState('');
  const [editRxDrug, setEditRxDrug] = useState('');
  const [editRxQty, setEditRxQty] = useState('');
  const [editRxDoctor, setEditRxDoctor] = useState('');
  const [editRxRefills, setEditRxRefills] = useState('');
  const [editRxStatus, setEditRxStatus] = useState<'Pending' | 'Dispensed' | 'Cancelled'>('Pending');
  const [editRxInstructions, setEditRxInstructions] = useState('');

  // Edit Inventory States
  const [isEditingInv, setIsEditingInv] = useState(false);
  const [editInvDrug, setEditInvDrug] = useState('');
  const [editInvStock, setEditInvStock] = useState('');
  const [editInvUnit, setEditInvUnit] = useState('');
  const [editInvThreshold, setEditInvThreshold] = useState('');
  const [editInvLocation, setEditInvLocation] = useState('');
  const [editInvBatch, setEditInvBatch] = useState('');
  const [editInvExpiry, setEditInvExpiry] = useState('');

  const handleRxSort = (field: keyof Prescription) => {
    if (rxSortField === field) {
      setRxSortOrder(rxSortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setRxSortField(field);
      setRxSortOrder('asc');
    }
  };

  const getRxSortIcon = (field: keyof Prescription) => {
    if (rxSortField !== field) return ' ↕';
    return rxSortOrder === 'asc' ? ' ▲' : ' ▼';
  };

  const handleInvSort = (field: keyof DrugInventory) => {
    if (invSortField === field) {
      setInvSortOrder(invSortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setInvSortField(field);
      setInvSortOrder('asc');
    }
  };

  const getInvSortIcon = (field: keyof DrugInventory) => {
    if (invSortField !== field) return ' ↕';
    return invSortOrder === 'asc' ? ' ▲' : ' ▼';
  };

  // Filter & Sort Rx
  const processedPrescriptions = prescriptions
    .filter(rx => {
      const matchSearch = rx.patient.toLowerCase().includes(rxSearch.toLowerCase()) ||
        rx.id.toLowerCase().includes(rxSearch.toLowerCase()) ||
        rx.drug.toLowerCase().includes(rxSearch.toLowerCase());
      const matchStatus = rxStatusFilter === 'All' || rx.status === rxStatusFilter;
      return matchSearch && matchStatus;
    })
    .sort((a, b) => {
      let aVal = a[rxSortField];
      let bVal = b[rxSortField];
      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = (bVal as string).toLowerCase();
      }
      if (aVal < bVal) return rxSortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return rxSortOrder === 'asc' ? 1 : -1;
      return 0;
    });

  // Filter & Sort Inventory
  const processedInventory = inventory
    .filter(item => {
      const matchSearch = item.drug.toLowerCase().includes(invSearch.toLowerCase());
      const matchStatus = invStatusFilter === 'All' || item.status === invStatusFilter;
      return matchSearch && matchStatus;
    })
    .sort((a, b) => {
      let aVal = a[invSortField];
      let bVal = b[invSortField];
      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = (bVal as string).toLowerCase();
      }
      if (aVal < bVal) return invSortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return invSortOrder === 'asc' ? 1 : -1;
      return 0;
    });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient || !qty) return;

    const qtyNum = parseInt(qty);
    const refillsNum = parseInt(refills || '0');
    const newRx: Prescription = {
      id: `RX-00${prescriptions.length + 1}`,
      patient,
      drug: selectedDrug,
      qty: qtyNum,
      doctor,
      date: 'Jun 13, 2026',
      status,
      instructions: instructions || 'Use as directed by physician.',
      refills: refillsNum,
    };

    setPrescriptions([newRx, ...prescriptions]);

    if (status === 'Dispensed') {
      setInventory(inventory.map(item => {
        if (item.drug === selectedDrug) {
          const nextStock = Math.max(0, item.stock - qtyNum);
          const nextStatus = nextStock <= item.threshold / 2 ? 'Critical' : nextStock <= item.threshold ? 'Low Stock' : 'In Stock';
          return { ...item, stock: nextStock, status: nextStatus };
        }
        return item;
      }));
    }

    setPatient('');
    setQty('10');
    setInstructions('');
    setRefills('0');
    setShowModal(false);
  };

  const handleDispense = (rxId: string, drugName: string, qtyNeeded: number) => {
    setPrescriptions(prescriptions.map(p => p.id === rxId ? { ...p, status: 'Dispensed' } : p));
    setInventory(inventory.map(item => {
      if (item.drug === drugName) {
        const nextStock = Math.max(0, item.stock - qtyNeeded);
        const nextStatus = nextStock <= item.threshold / 2 ? 'Critical' : nextStock <= item.threshold ? 'Low Stock' : 'In Stock';
        return { ...item, stock: nextStock, status: nextStatus };
      }
      return item;
    }));
  };

  const handleEditRxSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPrescription) return;

    const updatedRx: Prescription = {
      ...selectedPrescription,
      patient: editRxPatient,
      drug: editRxDrug,
      qty: parseInt(editRxQty),
      doctor: editRxDoctor,
      refills: parseInt(editRxRefills),
      status: editRxStatus,
      instructions: editRxInstructions,
    };

    setPrescriptions(prescriptions.map(p => p.id === selectedPrescription.id ? updatedRx : p));
    setSelectedPrescription(updatedRx);
    setIsEditingRx(false);
  };

  const startEditingRx = () => {
    if (!selectedPrescription) return;
    setEditRxPatient(selectedPrescription.patient);
    setEditRxDrug(selectedPrescription.drug);
    setEditRxQty(selectedPrescription.qty.toString());
    setEditRxDoctor(selectedPrescription.doctor);
    setEditRxRefills(selectedPrescription.refills.toString());
    setEditRxStatus(selectedPrescription.status);
    setEditRxInstructions(selectedPrescription.instructions);
    setIsEditingRx(true);
  };

  const handleEditInvSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInventory) return;

    const stockNum = parseInt(editInvStock);
    const threshNum = parseInt(editInvThreshold);
    const nextStatus = stockNum <= threshNum / 2 ? 'Critical' : stockNum <= threshNum ? 'Low Stock' : 'In Stock';

    const updatedInv: DrugInventory = {
      ...selectedInventory,
      drug: editInvDrug,
      stock: stockNum,
      unit: editInvUnit,
      threshold: threshNum,
      location: editInvLocation,
      batch: editInvBatch,
      expiry: editInvExpiry,
      status: nextStatus as any,
    };

    setInventory(inventory.map(item => item.drug === selectedInventory.drug ? updatedInv : item));
    setSelectedInventory(updatedInv);
    setIsEditingInv(false);
  };

  const startEditingInv = () => {
    if (!selectedInventory) return;
    setEditInvDrug(selectedInventory.drug);
    setEditInvStock(selectedInventory.stock.toString());
    setEditInvUnit(selectedInventory.unit);
    setEditInvThreshold(selectedInventory.threshold.toString());
    setEditInvLocation(selectedInventory.location);
    setEditInvBatch(selectedInventory.batch);
    setEditInvExpiry(selectedInventory.expiry);
    setIsEditingInv(true);
  };

  // Read permission enforcement
  if (!canRead) {
    return (
      <div className="card animate-fade-in" style={{ padding: 40, textAlign: 'center', color: 'var(--accent-red)' }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🔒</div>
        <h2>Access Denied</h2>
        <p style={{ marginTop: 10 }}>Your active role (<strong>{activeRole}</strong>) does not have READ permissions for Pharmacy & Prescriptions.</p>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>Please switch roles in the top header selector to Platform Admin or Pharmacist.</p>
      </div>
    );
  }

  // Render Full-Page Details if selectedPrescription is set
  if (selectedPrescription) {
    return (
      <div className="animate-fade-in">
        <div style={{ marginBottom: 16, display: 'flex', gap: 12 }}>
          <button className="btn btn-ghost" onClick={() => { setSelectedPrescription(null); setIsEditingRx(false); }} style={{ padding: '6px 12px', fontSize: 13 }}>
            ← Back to Pharmacy
          </button>
          {!isEditingRx && canWrite && (
            <button className="btn btn-primary" onClick={startEditingRx} style={{ padding: '6px 12px', fontSize: 13, marginLeft: 'auto' }}>
              ✏️ Edit Prescription
            </button>
          )}
        </div>

        <div className="page-header" style={{ marginBottom: 20 }}>
          <div>
            <h1>💊 Prescription Slip: {selectedPrescription.id}</h1>
            <p className="page-subtitle">{isEditingRx ? 'Editing dispensing case sheet details' : 'Drug dispensing instruction sheet'}</p>
          </div>
        </div>

        {isEditingRx ? (
          <form onSubmit={handleEditRxSubmit} className="card">
            <div className="card-header">
              <span className="card-title">Edit Order Information</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginTop: 12 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-rx-patient">Patient Name</label>
                <input
                  id="edit-rx-patient"
                  className="form-input"
                  value={editRxPatient}
                  onChange={e => setEditRxPatient(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-rx-drug">Medicine Prescribed</label>
                <select
                  id="edit-rx-drug"
                  className="form-input"
                  value={editRxDrug}
                  onChange={e => setEditRxDrug(e.target.value)}
                >
                  {inventory.map(item => (
                    <option key={item.drug} value={item.drug}>{item.drug}</option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-rx-qty">Quantity</label>
                <input
                  id="edit-rx-qty"
                  type="number"
                  min="1"
                  className="form-input"
                  value={editRxQty}
                  onChange={e => setEditRxQty(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-rx-doctor">Prescribing Practitioner</label>
                <select
                  id="edit-rx-doctor"
                  className="form-input"
                  value={editRxDoctor}
                  onChange={e => setEditRxDoctor(e.target.value)}
                >
                  <option value="Dr. Smith">Dr. Smith</option>
                  <option value="Dr. Lee">Dr. Lee</option>
                  <option value="Dr. Park">Dr. Park</option>
                  <option value="Dr. Adams">Dr. Adams</option>
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-rx-refills">Refill Allowance</label>
                <input
                  id="edit-rx-refills"
                  type="number"
                  min="0"
                  className="form-input"
                  value={editRxRefills}
                  onChange={e => setEditRxRefills(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-rx-status">Current Status</label>
                <select
                  id="edit-rx-status"
                  className="form-input"
                  value={editRxStatus}
                  onChange={e => setEditRxStatus(e.target.value as any)}
                >
                  <option value="Pending">Pending</option>
                  <option value="Dispensed">Dispensed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '20px 0' }} />

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="edit-rx-instructions">Patient Intake Directives</label>
              <textarea
                id="edit-rx-instructions"
                className="form-input"
                rows={3}
                value={editRxInstructions}
                onChange={e => setEditRxInstructions(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 24 }}>
              <button type="button" className="btn btn-ghost" onClick={() => setIsEditingRx(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Save Changes
              </button>
            </div>
          </form>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24 }}>
            <div className="card">
              <div className="card-header">
                <span className="card-title">Order Information</span>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginTop: 12 }}>
                <div className="info-item">
                  <div className="info-label">Patient Name</div>
                  <div className="info-value">{selectedPrescription.patient}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Issued Date</div>
                  <div className="info-value">{selectedPrescription.date}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Medicine Prescribed</div>
                  <div className="info-value" style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>{selectedPrescription.drug}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Quantity</div>
                  <div className="info-value">{selectedPrescription.qty} units</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Prescribing Practitioner</div>
                  <div className="info-value">{selectedPrescription.doctor}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Refill Allowance</div>
                  <div className="info-value">{selectedPrescription.refills} refills</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Current Status</div>
                  <div className="info-value"><span className={`badge ${rxStatusClass[selectedPrescription.status]}`}>{selectedPrescription.status}</span></div>
                </div>
              </div>

              <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '20px 0' }} />
              <div>
                <div className="info-label">Patient Intake Directives</div>
                <div className="info-value" style={{ marginTop: 6 }}>{selectedPrescription.instructions}</div>
              </div>
            </div>

            {selectedPrescription.status === 'Pending' && (
              <div className="card" style={{ height: 'fit-content' }}>
                <div className="card-header">
                  <span className="card-title">Dispense Drug Action</span>
                </div>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>Reconcile pharmacy inventory logs and release medicine package to patient.</p>
                <button 
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  onClick={() => {
                    handleDispense(selectedPrescription.id, selectedPrescription.drug, selectedPrescription.qty);
                    setSelectedPrescription({ ...selectedPrescription, status: 'Dispensed' });
                  }}
                >
                  Dispense Prescription
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // Render Full-Page Details if selectedInventory is set
  if (selectedInventory) {
    return (
      <div className="animate-fade-in">
        <div style={{ marginBottom: 16, display: 'flex', gap: 12 }}>
          <button className="btn btn-ghost" onClick={() => { setSelectedInventory(null); setIsEditingInv(false); }} style={{ padding: '6px 12px', fontSize: 13 }}>
            ← Back to Pharmacy
          </button>
          {!isEditingInv && canWrite && (
            <button className="btn btn-primary" onClick={startEditingInv} style={{ padding: '6px 12px', fontSize: 13, marginLeft: 'auto' }}>
              ✏️ Edit Catalog Item
            </button>
          )}
        </div>

        <div className="page-header" style={{ marginBottom: 20 }}>
          <div>
            <h1>💊 Drug Catalog File: {selectedInventory.drug}</h1>
            <p className="page-subtitle">{isEditingInv ? 'Editing catalog parameters and batch details' : 'Batch logging and pharmacy storage location'}</p>
          </div>
        </div>

        {isEditingInv ? (
          <form onSubmit={handleEditInvSubmit} className="card">
            <div className="card-header">
              <span className="card-title">Edit Catalog Inventory Data</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginTop: 12 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-inv-drug">Medicine Name</label>
                <input
                  id="edit-inv-drug"
                  className="form-input"
                  value={editInvDrug}
                  onChange={e => setEditInvDrug(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-inv-stock">Current Stock Count</label>
                <input
                  id="edit-inv-stock"
                  type="number"
                  min="0"
                  className="form-input"
                  value={editInvStock}
                  onChange={e => setEditInvStock(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-inv-unit">Unit of Measure</label>
                <input
                  id="edit-inv-unit"
                  className="form-input"
                  value={editInvUnit}
                  onChange={e => setEditInvUnit(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-inv-threshold">Minimum Level Threshold</label>
                <input
                  id="edit-inv-threshold"
                  type="number"
                  min="1"
                  className="form-input"
                  value={editInvThreshold}
                  onChange={e => setEditInvThreshold(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-inv-location">Warehouse Storage location</label>
                <input
                  id="edit-inv-location"
                  className="form-input"
                  value={editInvLocation}
                  onChange={e => setEditInvLocation(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-inv-batch">Lot Batch Code</label>
                <input
                  id="edit-inv-batch"
                  className="form-input"
                  value={editInvBatch}
                  onChange={e => setEditInvBatch(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-inv-expiry">Lot Expiration Date</label>
                <input
                  id="edit-inv-expiry"
                  type="date"
                  className="form-input"
                  value={editInvExpiry}
                  onChange={e => setEditInvExpiry(e.target.value)}
                  required
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 24 }}>
              <button type="button" className="btn btn-ghost" onClick={() => setIsEditingInv(false)}>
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
              <span className="card-title">Catalog Inventory Data</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 24, marginTop: 12 }}>
              <div className="info-item">
                <div className="info-label">Medicine Name</div>
                <div className="info-value">{selectedInventory.drug}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Inventory Status</div>
                <div className="info-value"><span className={`badge ${invStatusClass[selectedInventory.status]}`}>{selectedInventory.status}</span></div>
              </div>
              <div className="info-item">
                <div className="info-label">Current Stock Count</div>
                <div className="info-value" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{selectedInventory.stock} {selectedInventory.unit}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Minimum Level Threshold</div>
                <div className="info-value">{selectedInventory.threshold} units</div>
              </div>
              <div className="info-item">
                <div className="info-label">Warehouse Storage location</div>
                <div className="info-value">{selectedInventory.location}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Lot Batch Code</div>
                <div className="info-value"><code>{selectedInventory.batch}</code></div>
              </div>
              <div className="info-item" style={{ gridColumn: 'span 3' }}>
                <div className="info-label">Lot Expiration Date</div>
                <div className="info-value" style={{ color: 'var(--accent-red)' }}>{selectedInventory.expiry}</div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Pharmacy</h1>
          <p className="page-subtitle">Prescriptions and drug dispensing management</p>
        </div>
        {canWrite && (
          <button id="btn-new-prescription" className="btn btn-primary" onClick={() => setShowModal(true)}>
            + New Prescription
          </button>
        )}
      </div>

      <div className="stats-grid">
        {[
          { label: 'Prescriptions Today', value: prescriptions.length, color: 'cyan', icon: '💊' },
          { label: 'Dispensed', value: prescriptions.filter(r => r.status === 'Dispensed').length, color: 'green', icon: '✅' },
          { label: 'Pending', value: prescriptions.filter(r => r.status === 'Pending').length, color: 'amber', icon: '⏳' },
          { label: 'Low Stock Drugs', value: inventory.filter(i => i.status !== 'In Stock').length, color: 'purple', icon: '⚠️' },
        ].map(s => (
          <div key={s.label} className={`stat-card ${s.color}`}>
            <div className={`stat-icon ${s.color}`}>{s.icon}</div>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="content-grid" style={{ marginTop: 24 }}>
        {/* Prescriptions Panel */}
        <div className="card">
          <div className="card-header" style={{ flexWrap: 'wrap', gap: 8 }}>
            <span className="card-title">Recent Prescriptions</span>
            <div style={{ display: 'flex', gap: 6, marginLeft: 'auto' }}>
              <select
                className="form-input"
                style={{ width: 110, padding: 4, height: 'auto', fontSize: 12, marginBottom: 0 }}
                value={rxStatusFilter}
                onChange={e => setRxStatusFilter(e.target.value)}
              >
                <option value="All">All</option>
                <option value="Pending">Pending</option>
                <option value="Dispensed">Dispensed</option>
              </select>
              <input
                className="form-input"
                style={{ width: 130, padding: 4, height: 'auto', fontSize: 12 }}
                placeholder="Search..."
                value={rxSearch}
                onChange={e => setRxSearch(e.target.value)}
              />
            </div>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th onClick={() => handleRxSort('id')} style={{ cursor: 'pointer', userSelect: 'none' }}>Rx ID{getRxSortIcon('id')}</th>
                <th onClick={() => handleRxSort('patient')} style={{ cursor: 'pointer', userSelect: 'none' }}>Patient{getRxSortIcon('patient')}</th>
                <th onClick={() => handleRxSort('drug')} style={{ cursor: 'pointer', userSelect: 'none' }}>Drug{getRxSortIcon('drug')}</th>
                <th onClick={() => handleRxSort('qty')} style={{ cursor: 'pointer', userSelect: 'none' }}>Qty{getRxSortIcon('qty')}</th>
                <th onClick={() => handleRxSort('status')} style={{ cursor: 'pointer', userSelect: 'none' }}>Status{getRxSortIcon('status')}</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {processedPrescriptions.map(rx => (
                <tr key={rx.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedPrescription(rx)}>
                  <td style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>{rx.id}</td>
                  <td>{rx.patient}</td>
                  <td>{rx.drug}</td>
                  <td>{rx.qty}</td>
                  <td><span className={`badge ${rxStatusClass[rx.status]}`}>{rx.status}</span></td>
                  <td>
                    {rx.status === 'Pending' && (
                      <button 
                        className="btn btn-primary"
                        style={{ padding: '4px 8px', fontSize: 11 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDispense(rx.id, rx.drug, rx.qty);
                        }}
                      >
                        Dispense
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {processedPrescriptions.length === 0 && (
            <div className="empty-state">
              <div className="empty-state-title" style={{ fontSize: 13 }}>No prescriptions found</div>
            </div>
          )}
        </div>

        {/* Drug Inventory Panel */}
        <div className="card">
          <div className="card-header" style={{ flexWrap: 'wrap', gap: 8 }}>
            <span className="card-title">Drug Inventory Status</span>
            <div style={{ display: 'flex', gap: 6, marginLeft: 'auto' }}>
              <select
                className="form-input"
                style={{ width: 110, padding: 4, height: 'auto', fontSize: 12, marginBottom: 0 }}
                value={invStatusFilter}
                onChange={e => setInvStatusFilter(e.target.value)}
              >
                <option value="All">All</option>
                <option value="In Stock">In Stock</option>
                <option value="Low Stock">Low Stock</option>
                <option value="Critical">Critical</option>
              </select>
              <input
                className="form-input"
                style={{ width: 130, padding: 4, height: 'auto', fontSize: 12 }}
                placeholder="Search..."
                value={invSearch}
                onChange={e => setInvSearch(e.target.value)}
              />
            </div>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th onClick={() => handleInvSort('drug')} style={{ cursor: 'pointer', userSelect: 'none' }}>Drug{getInvSortIcon('drug')}</th>
                <th onClick={() => handleInvSort('stock')} style={{ cursor: 'pointer', userSelect: 'none' }}>Stock{getInvSortIcon('stock')}</th>
                <th onClick={() => handleInvSort('unit')} style={{ cursor: 'pointer', userSelect: 'none' }}>Unit{getInvSortIcon('unit')}</th>
                <th onClick={() => handleInvSort('status')} style={{ cursor: 'pointer', userSelect: 'none' }}>Status{getInvSortIcon('status')}</th>
              </tr>
            </thead>
            <tbody>
              {processedInventory.map(item => (
                <tr key={item.drug} style={{ cursor: 'pointer' }} onClick={() => setSelectedInventory(item)}>
                  <td>{item.drug}</td>
                  <td style={{
                    color: item.status === 'Critical' ? 'var(--accent-red)' :
                      item.status === 'Low Stock' ? 'var(--accent-amber)' : 'var(--text-primary)',
                    fontWeight: 600
                  }}>{item.stock}</td>
                  <td>{item.unit}</td>
                  <td><span className={`badge ${invStatusClass[item.status]}`}>{item.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          {processedInventory.length === 0 && (
            <div className="empty-state">
              <div className="empty-state-title" style={{ fontSize: 13 }}>No medicines matched</div>
            </div>
          )}
        </div>
      </div>

      {/* New Prescription Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-container" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">💊 Add Prescription</span>
              <span className="modal-close" onClick={() => setShowModal(false)}>&times;</span>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="pharmacy-patient-input">Patient Name</label>
                  <input
                    id="pharmacy-patient-input"
                    className="form-input"
                    placeholder="e.g. Sarah Johnson"
                    value={patient}
                    onChange={e => setPatient(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="pharmacy-drug-input">Select Medicine</label>
                  <select
                    id="pharmacy-drug-input"
                    className="form-input"
                    value={selectedDrug}
                    onChange={e => setSelectedDrug(e.target.value)}
                  >
                    {inventory.map(item => (
                      <option key={item.drug} value={item.drug}>{item.drug} (Available: {item.stock})</option>
                    ))}
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="pharmacy-qty-input">Quantity</label>
                  <input
                    id="pharmacy-qty-input"
                    type="number"
                    min="1"
                    className="form-input"
                    value={qty}
                    onChange={e => setQty(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="pharmacy-refills-input">Allowed Refills</label>
                  <input
                    id="pharmacy-refills-input"
                    type="number"
                    min="0"
                    className="form-input"
                    value={refills}
                    onChange={e => setRefills(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="pharmacy-instructions-input">Intake Instructions</label>
                  <input
                    id="pharmacy-instructions-input"
                    className="form-input"
                    placeholder="e.g. Take 1 tablet daily"
                    value={instructions}
                    onChange={e => setInstructions(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="pharmacy-doctor-input">Prescribing Doctor</label>
                  <select
                    id="pharmacy-doctor-input"
                    className="form-input"
                    value={doctor}
                    onChange={e => setDoctor(e.target.value)}
                  >
                    <option value="Dr. Smith">Dr. Smith</option>
                    <option value="Dr. Lee">Dr. Lee</option>
                    <option value="Dr. Park">Dr. Park</option>
                    <option value="Dr. Adams">Dr. Adams</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="pharmacy-status-input">Status</label>
                  <select
                    id="pharmacy-status-input"
                    className="form-input"
                    value={status}
                    onChange={e => setStatus(e.target.value as 'Pending' | 'Dispensed')}
                  >
                    <option value="Pending">Queue as Pending</option>
                    <option value="Dispensed">Dispense Immediately</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setShowModal(false)}>Cancel</button>
                <button id="btn-save-rx" type="submit" className="btn btn-primary">Save Prescription</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
