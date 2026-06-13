import { useState, useEffect } from 'react';
import { checkPermission, getCurrentRole } from '../utils/rbac';

interface Patient {
  id: string;
  name: string;
  dob: string;
  gender: string;
  phone: string;
  condition: string;
  status: string;
  last: string;
  email: string;
  address: string;
  kin: string;
  insurance: string;
}

const INITIAL_PATIENTS: Patient[] = [
  { id: 'P-001', name: 'Sarah Johnson', dob: '1990-03-15', gender: 'Female', phone: '+1 555-0101', condition: 'Hypertension', status: 'Active', last: 'Jun 13, 2026', email: 'sarah.j@gmail.com', address: '789 Oak Ave, Health City', kin: 'Robert Johnson (Spouse)', insurance: 'Aetna HMO' },
  { id: 'P-002', name: 'Michael Chen', dob: '1972-08-22', gender: 'Male', phone: '+1 555-0102', condition: 'Diabetes T2', status: 'Active', last: 'Jun 12, 2026', email: 'mchen@yahoo.com', address: '456 Maple Rd, Health City', kin: 'Lin Chen (Spouse)', insurance: 'Blue Cross PPO' },
  { id: 'P-003', name: 'Emma Williams', dob: '1996-01-10', gender: 'Female', phone: '+1 555-0103', condition: 'Appendicitis', status: 'Admitted', last: 'Jun 13, 2026', email: 'ewilliams96@gmail.com', address: '123 Pine St, Health City', kin: 'David Williams (Father)', insurance: 'UnitedHealth' },
  { id: 'P-004', name: 'James Brown', dob: '1957-11-30', gender: 'Male', phone: '+1 555-0104', condition: 'Cardiac Arrhythmia', status: 'Monitoring', last: 'Jun 11, 2026', email: 'jbrown@gmail.com', address: '321 Elm St, Health City', kin: 'Mary Brown (Wife)', insurance: 'Cigna Silver' },
  { id: 'P-005', name: 'Aisha Patel', dob: '1983-06-05', gender: 'Female', phone: '+1 555-0105', condition: 'Fracture', status: 'Discharged', last: 'Jun 10, 2026', email: 'a.patel@clinic.org', address: '555 Birch Rd, Health City', kin: 'Karan Patel (Brother)', insurance: 'Self Pay' },
  { id: 'P-006', name: 'Robert Davis', dob: '1965-09-18', gender: 'Male', phone: '+1 555-0106', condition: 'COPD', status: 'Active', last: 'Jun 9, 2026', email: 'rdavis@gmail.com', address: '222 Walnut Dr, Health City', kin: 'Susan Davis (Spouse)', insurance: 'Medicare Advantage' },
  { id: 'P-007', name: 'Linda Martinez', dob: '1978-04-25', gender: 'Female', phone: '+1 555-0107', condition: 'Asthma', status: 'Active', last: 'Jun 8, 2026', email: 'lmartinez@gmail.com', address: '999 Spruce Ave, Health City', kin: 'Carlos Martinez (Husband)', insurance: 'Humana Gold' },
  { id: 'P-008', name: 'Ahmed Hassan', dob: '2018-02-14', gender: 'Male', phone: '+1 555-0108', condition: 'Pediatric Fever', status: 'Discharged', last: 'Jun 7, 2026', email: 'ahassan@outlook.com', address: '888 Cedar Ln, Health City', kin: 'Fatima Hassan (Mother)', insurance: 'Blue Cross Shield' },
];

const statusClass: Record<string, string> = {
  Active: 'badge-green', Admitted: 'badge-cyan', Monitoring: 'badge-amber', Discharged: 'badge-gray',
};

declare global {
  interface Window {
    healthos_patients?: Patient[];
  }
}

export function PatientsPage() {
  const [activeRole, setActiveRole] = useState(getCurrentRole());

  useEffect(() => {
    const handleRoleUpdate = () => {
      setActiveRole(getCurrentRole());
    };
    window.addEventListener('healthos-permissions-update', handleRoleUpdate);
    return () => window.removeEventListener('healthos-permissions-update', handleRoleUpdate);
  }, []);

  const canRead = checkPermission('Patients', 'read');
  const canWrite = checkPermission('Patients', 'write');

  const [patients, setPatients] = useState<Patient[]>(() => {
    if (!window.healthos_patients) {
      window.healthos_patients = INITIAL_PATIENTS;
    }
    return window.healthos_patients;
  });

  useEffect(() => {
    // Fetch from real backend microservice on mount
    fetch('http://localhost:3004/api/v1/patients')
      .then(res => res.json())
      .then(data => {
        const list = Array.isArray(data) ? data : data.data;
        if (Array.isArray(list) && list.length > 0) {
          const mapped = list.map((p: any) => ({
            id: p.id || `P-${Math.random().toString(36).substr(2, 3).toUpperCase()}`,
            name: p.firstName ? `${p.firstName} ${p.lastName}` : p.name,
            dob: p.dob || '1990-01-01',
            gender: p.gender || 'Female',
            phone: p.phone || '+1 555-0100',
            condition: p.condition || 'Routine Consult',
            status: p.status || 'Active',
            last: p.lastVisit || 'Jun 13, 2026',
            email: p.email || 'patient@healthos.com',
            address: p.address || 'Not Provided',
            kin: p.nextOfKin || 'Not Provided',
            insurance: p.insurance || 'Self Pay',
          }));
          window.healthos_patients = mapped;
          setPatients(mapped);
        }
      })
      .catch(() => {
        // Safe fallback to INITIAL_PATIENTS already set in state
      });

    const handleSync = () => {
      if (window.healthos_patients) {
        setPatients(window.healthos_patients);
      }
    };
    window.addEventListener('healthos-patients-update', handleSync);
    return () => window.removeEventListener('healthos-patients-update', handleSync);
  }, []);

  const updatePatients = (newPatients: Patient[]) => {
    window.healthos_patients = newPatients;
    setPatients(newPatients);
    window.dispatchEvent(new Event('healthos-patients-update'));
  };
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [genderFilter, setGenderFilter] = useState('All');

  // Sorting state
  const [sortField, setSortField] = useState<keyof Patient>('id');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Form states
  const [name, setName] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Female');
  const [phone, setPhone] = useState('');
  const [condition, setCondition] = useState('');
  const [status, setStatus] = useState('Active');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [kin, setKin] = useState('');
  const [insurance, setInsurance] = useState('Self Pay');

  // Edit Form States
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDob, setEditDob] = useState('');
  const [editGender, setEditGender] = useState('Female');
  const [editPhone, setEditPhone] = useState('');
  const [editCondition, setEditCondition] = useState('');
  const [editStatus, setEditStatus] = useState('Active');
  const [editEmail, setEditEmail] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editKin, setEditKin] = useState('');
  const [editInsurance, setEditInsurance] = useState('Self Pay');

  const tabs = ['All', 'Admitted', 'Active', 'Discharged'];

  const handleSort = (field: keyof Patient) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const getSortIcon = (field: keyof Patient) => {
    if (sortField !== field) return ' ↕';
    return sortOrder === 'asc' ? ' ▲' : ' ▼';
  };

  // Filter & Sort patients
  const processedPatients = patients
    .filter(p => {
      const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.id.toLowerCase().includes(search.toLowerCase()) ||
        p.condition.toLowerCase().includes(search.toLowerCase()) ||
        p.phone.includes(search);
      const matchTab = activeTab === 'All' || p.status === activeTab;
      const matchGender = genderFilter === 'All' || p.gender === genderFilter;
      return matchSearch && matchTab && matchGender;
    })
    .sort((a, b) => {
      const aVal = String(a[sortField]).toLowerCase();
      const bVal = String(b[sortField]).toLowerCase();
      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite) {
      alert("Unauthorized: You do not have write permissions.");
      return;
    }
    if (!name || !phone) return;

    const newPatient: Patient = {
      id: `P-00${patients.length + 1}`,
      name,
      dob: dob || '1990-01-01',
      gender,
      phone,
      condition: condition || 'Routine Checkup',
      status,
      last: 'Jun 13, 2026',
      email: email || 'patient@healthos.com',
      address: address || 'Not Provided',
      kin: kin || 'Not Provided',
      insurance,
    };

    // Integrate POST API request to patients microservice
    fetch('http://localhost:3004/api/v1/patients', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-id': 'tenant-default'
      },
      body: JSON.stringify({
        firstName: name.split(' ')[0] || 'First',
        lastName: name.split(' ').slice(1).join(' ') || 'Last',
        dob: dob || '1990-01-01',
        gender: gender.toLowerCase() === 'male' ? 'male' : gender.toLowerCase() === 'female' ? 'female' : 'other',
        phone: phone || '+1 555-0100',
        email: email || 'patient@healthos.com',
        address: { line1: address || 'Not Provided' },
        emergencyContact: { name: kin || 'Not Provided' },
        insurance: { provider: insurance },
        allergies: [],
        notes: condition
      })
    }).catch(err => console.error('Failed to sync to Patients API:', err));

    updatePatients([newPatient, ...patients]);
    setName('');
    setDob('');
    setGender('Female');
    setPhone('');
    setCondition('');
    setStatus('Active');
    setEmail('');
    setAddress('');
    setKin('');
    setInsurance('Self Pay');
    setShowModal(false);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite) {
      alert("Unauthorized: You do not have write permissions.");
      return;
    }
    if (!selectedPatient) return;

    const updatedPatient: Patient = {
      ...selectedPatient,
      name: editName,
      dob: editDob,
      gender: editGender,
      phone: editPhone,
      condition: editCondition,
      status: editStatus,
      email: editEmail,
      address: editAddress,
      kin: editKin,
      insurance: editInsurance,
    };

    // Integrate PUT API request to patients microservice
    fetch(`http://localhost:3004/api/v1/patients/${selectedPatient.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-id': 'tenant-default'
      },
      body: JSON.stringify({
        firstName: editName.split(' ')[0] || 'First',
        lastName: editName.split(' ').slice(1).join(' ') || 'Last',
        dob: editDob || '1990-01-01',
        gender: editGender.toLowerCase() === 'male' ? 'male' : editGender.toLowerCase() === 'female' ? 'female' : 'other',
        phone: editPhone || '+1 555-0100',
        email: editEmail || 'patient@healthos.com',
        address: { line1: editAddress || 'Not Provided' },
        emergencyContact: { name: editKin || 'Not Provided' },
        insurance: { provider: editInsurance },
        status: editStatus.toLowerCase() === 'active' ? 'active' : 'inactive',
        notes: editCondition
      })
    }).catch(err => console.error('Failed to sync to Patients API:', err));

    updatePatients(patients.map(p => p.id === selectedPatient.id ? updatedPatient : p));
    setSelectedPatient(updatedPatient);
    setIsEditing(false);
  };

  const startEditing = () => {
    if (!selectedPatient) return;
    setEditName(selectedPatient.name);
    setEditDob(selectedPatient.dob);
    setEditGender(selectedPatient.gender);
    setEditPhone(selectedPatient.phone);
    setEditCondition(selectedPatient.condition);
    setEditStatus(selectedPatient.status);
    setEditEmail(selectedPatient.email);
    setEditAddress(selectedPatient.address);
    setEditKin(selectedPatient.kin);
    setEditInsurance(selectedPatient.insurance);
    setIsEditing(true);
  };

  // Read permission enforcement
  if (!canRead) {
    return (
      <div className="card animate-fade-in" style={{ padding: 40, textAlign: 'center', color: 'var(--accent-red)' }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🔒</div>
        <h2>Access Denied</h2>
        <p style={{ marginTop: 10 }}>Your active role (<strong>{activeRole}</strong>) does not have READ permissions for Patients.</p>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>Please switch roles in the top header selector to Platform Admin or Recepionist.</p>
      </div>
    );
  }

  // Render Full-Page Details if selectedPatient is set
  if (selectedPatient) {
    return (
      <div className="animate-fade-in">
        <div style={{ marginBottom: 16, display: 'flex', gap: 12 }}>
          <button className="btn btn-ghost" onClick={() => { setSelectedPatient(null); setIsEditing(false); }} style={{ padding: '6px 12px', fontSize: 13 }}>
            ← Back to Patient Directory
          </button>
          {!isEditing && canWrite && (
            <button className="btn btn-primary" onClick={startEditing} style={{ padding: '6px 12px', fontSize: 13, marginLeft: 'auto' }}>
              ✏️ Edit Patient Details
            </button>
          )}
        </div>

        <div className="page-header" style={{ marginBottom: 20 }}>
          <div>
            <h1>👥 Patient Master File: {selectedPatient.name}</h1>
            <p className="page-subtitle">{isEditing ? 'Editing patient metrics and demographics' : 'Personal data, active conditions, and billing details'}</p>
          </div>
        </div>

        {isEditing ? (
          <form onSubmit={handleEditSubmit} className="card">
            <div className="card-header">
              <span className="card-title">Edit Demographics & Profile Information</span>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginTop: 12 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-name">Patient Full Name</label>
                <input
                  id="edit-name"
                  className="form-input"
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-status">Active Status</label>
                <select
                  id="edit-status"
                  className="form-input"
                  value={editStatus}
                  onChange={e => setEditStatus(e.target.value)}
                >
                  <option value="Active">Active</option>
                  <option value="Admitted">Admitted</option>
                  <option value="Monitoring">Monitoring</option>
                  <option value="Discharged">Discharged</option>
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-gender">Gender</label>
                <select
                  id="edit-gender"
                  className="form-input"
                  value={editGender}
                  onChange={e => setEditGender(e.target.value)}
                >
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-dob">Date of Birth</label>
                <input
                  id="edit-dob"
                  type="date"
                  className="form-input"
                  value={editDob}
                  onChange={e => setEditDob(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-phone">Primary Phone</label>
                <input
                  id="edit-phone"
                  className="form-input"
                  value={editPhone}
                  onChange={e => setEditPhone(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-email">Email Address</label>
                <input
                  id="edit-email"
                  type="email"
                  className="form-input"
                  value={editEmail}
                  onChange={e => setEditEmail(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-kin">Emergency Contact / Kin</label>
                <input
                  id="edit-kin"
                  className="form-input"
                  value={editKin}
                  onChange={e => setEditKin(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-insurance">Insurance Provider</label>
                <select
                  id="edit-insurance"
                  className="form-input"
                  value={editInsurance}
                  onChange={e => setEditInsurance(e.target.value)}
                >
                  <option value="Self Pay">Self Pay</option>
                  <option value="Aetna HMO">Aetna HMO</option>
                  <option value="Blue Cross PPO">Blue Cross PPO</option>
                  <option value="UnitedHealth">UnitedHealth</option>
                  <option value="Cigna Silver">Cigna Silver</option>
                  <option value="Medicare Advantage">Medicare Advantage</option>
                  <option value="Humana Gold">Humana Gold</option>
                  <option value="Blue Cross Shield">Blue Cross Shield</option>
                </select>
              </div>
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '20px 0' }} />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-address">Residential Address</label>
                <input
                  id="edit-address"
                  className="form-input"
                  value={editAddress}
                  onChange={e => setEditAddress(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="edit-condition">Clinical Diagnostic Summary / Comments</label>
                <input
                  id="edit-condition"
                  className="form-input"
                  value={editCondition}
                  onChange={e => setEditCondition(e.target.value)}
                />
              </div>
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
              <span className="card-title">Demographics & Profile Information</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 24, marginTop: 12 }}>
              <div className="info-item">
                <div className="info-label">Patient ID / MRN</div>
                <div className="info-value" style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>{selectedPatient.id}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Active Status</div>
                <div className="info-value"><span className={`badge ${statusClass[selectedPatient.status]}`}>{selectedPatient.status}</span></div>
              </div>
              <div className="info-item">
                <div className="info-label">Gender</div>
                <div className="info-value">{selectedPatient.gender}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Date of Birth</div>
                <div className="info-value">{selectedPatient.dob}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Primary Phone</div>
                <div className="info-value">{selectedPatient.phone}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Email Address</div>
                <div className="info-value">{selectedPatient.email}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Emergency Contact / Kin</div>
                <div className="info-value">{selectedPatient.kin}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Insurance Provider</div>
                <div className="info-value">{selectedPatient.insurance}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Last Consult Visit</div>
                <div className="info-value">{selectedPatient.last}</div>
              </div>
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '20px 0' }} />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div>
                <div className="info-label">Residential Address</div>
                <div className="info-value" style={{ marginTop: 6, color: 'var(--text-primary)' }}>{selectedPatient.address}</div>
              </div>
              <div>
                <div className="info-label">Clinical Diagnostic Summary / Comments</div>
                <div className="info-value" style={{ marginTop: 6, color: 'var(--accent-amber)' }}>{selectedPatient.condition}</div>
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
          <h1>Patients</h1>
          <p className="page-subtitle">{patients.length} registered patients</p>
        </div>
        {canWrite && (
          <button id="btn-add-patient" className="btn btn-primary" onClick={() => setShowModal(true)}>
            + New Patient
          </button>
        )}
      </div>

      <div className="full-card">
        <div className="card-header" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="tabs">
            {tabs.map(tab => (
              <div
                key={tab}
                className={`tab ${activeTab === tab ? 'active' : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginLeft: 'auto' }}>
            <select
              id="gender-filter"
              className="form-input"
              style={{ width: 140, padding: '6px 12px', height: 'auto', marginBottom: 0 }}
              value={genderFilter}
              onChange={e => setGenderFilter(e.target.value)}
            >
              <option value="All">All Genders</option>
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Other">Other</option>
            </select>
            
            <input
              id="patient-search"
              className="form-input"
              style={{ width: 220, padding: '6px 12px' }}
              placeholder="Search patients…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th onClick={() => handleSort('id')} style={{ cursor: 'pointer', userSelect: 'none' }}>Patient ID{getSortIcon('id')}</th>
              <th onClick={() => handleSort('name')} style={{ cursor: 'pointer', userSelect: 'none' }}>Name{getSortIcon('name')}</th>
              <th onClick={() => handleSort('dob')} style={{ cursor: 'pointer', userSelect: 'none' }}>Date of Birth{getSortIcon('dob')}</th>
              <th onClick={() => handleSort('gender')} style={{ cursor: 'pointer', userSelect: 'none' }}>Gender{getSortIcon('gender')}</th>
              <th onClick={() => handleSort('phone')} style={{ cursor: 'pointer', userSelect: 'none' }}>Phone{getSortIcon('phone')}</th>
              <th onClick={() => handleSort('condition')} style={{ cursor: 'pointer', userSelect: 'none' }}>Condition{getSortIcon('condition')}</th>
              <th onClick={() => handleSort('status')} style={{ cursor: 'pointer', userSelect: 'none' }}>Status{getSortIcon('status')}</th>
              <th onClick={() => handleSort('last')} style={{ cursor: 'pointer', userSelect: 'none' }}>Last Visit{getSortIcon('last')}</th>
            </tr>
          </thead>
          <tbody>
            {processedPatients.map(p => (
              <tr key={p.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedPatient(p)}>
                <td style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>{p.id}</td>
                <td>
                  <div className="patient-cell">
                    <div className="avatar-sm">{p.name.split(' ').map(n => n[0]).join('')}</div>
                    {p.name}
                  </div>
                </td>
                <td>{p.dob}</td>
                <td>{p.gender}</td>
                <td>{p.phone}</td>
                <td>{p.condition}</td>
                <td><span className={`badge ${statusClass[p.status]}`}>{p.status}</span></td>
                <td>{p.last}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {processedPatients.length === 0 && (
          <div className="empty-state">
            <div className="empty-state-icon">👥</div>
            <div className="empty-state-title">No patients found</div>
            <div className="empty-state-text">Try a different search term or filter</div>
          </div>
        )}
      </div>

      {/* New Patient Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-container" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">👥 Register New Patient</span>
              <span className="modal-close" onClick={() => setShowModal(false)}>&times;</span>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="patient-name-input">Full Name</label>
                  <input
                    id="patient-name-input"
                    className="form-input"
                    placeholder="e.g. Jane Doe"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="patient-dob-input">Date of Birth</label>
                  <input
                    id="patient-dob-input"
                    type="date"
                    className="form-input"
                    value={dob}
                    onChange={e => setDob(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="patient-gender-input">Gender</label>
                  <select
                    id="patient-gender-input"
                    className="form-input"
                    value={gender}
                    onChange={e => setGender(e.target.value)}
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="patient-phone-input">Phone Number</label>
                  <input
                    id="patient-phone-input"
                    type="tel"
                    className="form-input"
                    placeholder="e.g. +1 555-0199"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="patient-email-input">Email Address</label>
                  <input
                    id="patient-email-input"
                    type="email"
                    className="form-input"
                    placeholder="e.g. jdoe@gmail.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="patient-address-input">Home Address</label>
                  <input
                    id="patient-address-input"
                    className="form-input"
                    placeholder="Residential address..."
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="patient-kin-input">Next of Kin</label>
                  <input
                    id="patient-kin-input"
                    className="form-input"
                    placeholder="Emergency Contact Name & Relation..."
                    value={kin}
                    onChange={e => setKin(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="patient-insurance-input">Insurance Plan</label>
                  <input
                    id="patient-insurance-input"
                    className="form-input"
                    placeholder="e.g. UnitedHealth, Cigna, Self Pay"
                    value={insurance}
                    onChange={e => setInsurance(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="patient-condition-input">Condition / Reason</label>
                  <input
                    id="patient-condition-input"
                    className="form-input"
                    placeholder="e.g. Asthma, Hypertension"
                    value={condition}
                    onChange={e => setCondition(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="patient-status-input">Status</label>
                  <select
                    id="patient-status-input"
                    className="form-input"
                    value={status}
                    onChange={e => setStatus(e.target.value)}
                  >
                    <option value="Active">Active</option>
                    <option value="Admitted">Admitted</option>
                    <option value="Monitoring">Monitoring</option>
                    <option value="Discharged">Discharged</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setShowModal(false)}>Cancel</button>
                <button id="btn-save-new-patient" type="submit" className="btn btn-primary">Save Patient</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
