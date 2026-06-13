import { useState, useEffect } from 'react';
import { checkPermission, getCurrentRole } from '../utils/rbac';

interface InventoryItem {
  id: string;
  name: string;
  category: string;
  stock: number;
  unit: string;
  threshold: number;
  supplier: string;
  status: 'In Stock' | 'Low Stock' | 'Critical';
  location: string;
  sku: string;
  description: string;
}

const INITIAL_INVENTORY_ITEMS: InventoryItem[] = [
  { id: 'INV-001', name: 'Surgical Gloves (L)', category: 'PPE', stock: 450, unit: 'Pairs', threshold: 100, supplier: 'MedSupply Co.', status: 'In Stock', location: 'Section B, Shelf 1', sku: 'SKU-GLV-L', description: 'Sterile surgical gloves size L, powder-free latex.' },
  { id: 'INV-002', name: 'N95 Masks', category: 'PPE', stock: 68, unit: 'Units', threshold: 100, supplier: 'SafeGuard Ltd.', status: 'Low Stock', location: 'Section B, Shelf 3', sku: 'SKU-MSK-N95', description: 'Particulate respirator N95 masks for clinical protection.' },
  { id: 'INV-003', name: 'Syringes 5ml', category: 'Equipment', stock: 1200, unit: 'Units', threshold: 200, supplier: 'MedSupply Co.', status: 'In Stock', location: 'Section C, Shelf 2', sku: 'SKU-SYR-5ML', description: 'Disposable 5ml sterile luer-lock syringe needles.' },
  { id: 'INV-004', name: 'IV Drip Sets', category: 'Equipment', stock: 15, unit: 'Sets', threshold: 50, supplier: 'PharmaCare', status: 'Critical', location: 'Section D, Shelf 1', sku: 'SKU-IVD-SET', description: 'Gravity infusion IV drip tubing sets with flow regulator.' },
  { id: 'INV-005', name: 'Bandages (Roll)', category: 'Wound Care', stock: 320, unit: 'Rolls', threshold: 80, supplier: 'Bandex Inc.', status: 'In Stock', location: 'Section A, Shelf 4', sku: 'SKU-BDG-ROL', description: 'Cohesive elastic bandage rolls size 4-inch.' },
  { id: 'INV-006', name: 'Oxygen Cylinders', category: 'Equipment', stock: 8, unit: 'Cylinders', threshold: 10, supplier: 'GasWorks Ltd.', status: 'Low Stock', location: 'Gas Depository Room 2', sku: 'SKU-O2-CYL', description: 'Portable pressurized oxygen cylinders size E.' },
  { id: 'INV-007', name: 'Sterile Gauze Pads', category: 'Wound Care', stock: 890, unit: 'Packs', threshold: 150, supplier: 'Bandex Inc.', status: 'In Stock', location: 'Section A, Shelf 2', sku: 'SKU-GZ-PAD', description: '12-ply sterile cotton gauze pads size 4x4 inches.' },
];

const statusClass: Record<string, string> = {
  'In Stock': 'badge-green', 'Low Stock': 'badge-amber', Critical: 'badge-red',
};

const categoryColors: Record<string, string> = {
  PPE: 'badge-purple', Equipment: 'badge-cyan', 'Wound Care': 'badge-green',
};

export function InventoryPage() {
  const [activeRole, setActiveRole] = useState(getCurrentRole());

  useEffect(() => {
    const handleRoleUpdate = () => {
      setActiveRole(getCurrentRole());
    };
    window.addEventListener('healthos-permissions-update', handleRoleUpdate);
    return () => window.removeEventListener('healthos-permissions-update', handleRoleUpdate);
  }, []);

  const canRead = checkPermission('Inventory Items', 'read');
  const canWrite = checkPermission('Inventory Items', 'write');

  const [items, setItems] = useState<InventoryItem[]>(INITIAL_INVENTORY_ITEMS);

  useEffect(() => {
    // Fetch inventory items from backend microservice (Port 3010)
    fetch('http://localhost:3010/api/v1/items')
      .then(res => res.json())
      .then(data => {
        const list = Array.isArray(data) ? data : data.data;
        if (Array.isArray(list) && list.length > 0) {
          const mapped = list.map((item: any) => ({
            id: item.id || `INV-${Math.random().toString(36).substr(2, 3).toUpperCase()}`,
            name: item.name || 'Unknown',
            category: item.category || 'PPE',
            stock: item.stock || item.quantity || 0,
            unit: item.unit || 'Units',
            threshold: item.minThreshold || item.threshold || 50,
            supplier: item.supplier || 'MedSupply Co.',
            status: item.status || 'In Stock',
            location: item.location || 'Shelf A-1',
            sku: item.sku || 'SKU-UNKNOWN',
            description: item.description || 'No description provided.',
          }));
          setItems(mapped);
        }
      })
      .catch(() => {});
  }, []);

  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [showAddModal, setShowAddModal] = useState(false);

  // Sorting state
  const [sortField, setSortField] = useState<keyof InventoryItem>('id');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Add Form states
  const [name, setName] = useState('');
  const [category, setCategory] = useState('PPE');
  const [stock, setStock] = useState('');
  const [unit, setUnit] = useState('Units');
  const [threshold, setThreshold] = useState('50');
  const [supplier, setSupplier] = useState('');
  const [location, setLocation] = useState('');
  const [sku, setSku] = useState('');
  const [description, setDescription] = useState('');

  // Adjust stock states
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustType, setAdjustType] = useState<'add' | 'remove'>('add');

  // Edit states
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('PPE');
  const [editStock, setEditStock] = useState('');
  const [editUnit, setEditUnit] = useState('Units');
  const [editThreshold, setEditThreshold] = useState('50');
  const [editSupplier, setEditSupplier] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editSku, setEditSku] = useState('');
  const [editDescription, setEditDescription] = useState('');

  const critical = items.filter(i => i.status === 'Critical').length;
  const lowStock = items.filter(i => i.status === 'Low Stock').length;

  const handleSort = (field: keyof InventoryItem) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const getSortIcon = (field: keyof InventoryItem) => {
    if (sortField !== field) return ' ↕';
    return sortOrder === 'asc' ? ' ▲' : ' ▼';
  };

  // Filter & Sort items
  const processedItems = items
    .filter(item => {
      const matchSearch = item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.id.toLowerCase().includes(search.toLowerCase()) ||
        item.supplier.toLowerCase().includes(search.toLowerCase()) ||
        item.sku.toLowerCase().includes(search.toLowerCase());
      const matchCategory = categoryFilter === 'All' || item.category === categoryFilter;
      return matchSearch && matchCategory;
    })
    .sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];
      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = (bVal as string).toLowerCase();
      }
      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

  const handleCreateItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !stock) return;

    const stockNum = parseInt(stock);
    const threshNum = parseInt(threshold || '50');

    const status: InventoryItem['status'] = stockNum <= threshNum / 2 ? 'Critical' : stockNum <= threshNum ? 'Low Stock' : 'In Stock';

    const newItem: InventoryItem = {
      id: `INV-00${items.length + 1}`,
      name,
      category,
      stock: stockNum,
      unit,
      threshold: threshNum,
      supplier: supplier || 'Local Vendor',
      status,
      location: location || 'Warehouse Shelf general',
      sku: sku || `SKU-${name.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0,6)}`,
      description: description || 'No description provided.',
    };

    setItems([...items, newItem]);
    setName('');
    setStock('');
    setSupplier('');
    setLocation('');
    setSku('');
    setDescription('');
    setShowAddModal(false);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;

    const stockNum = parseInt(editStock);
    const threshNum = parseInt(editThreshold);
    const nextStatus: InventoryItem['status'] = stockNum <= threshNum / 2 ? 'Critical' : stockNum <= threshNum ? 'Low Stock' : 'In Stock';

    const updated: InventoryItem = {
      ...selectedItem,
      name: editName,
      category: editCategory,
      stock: stockNum,
      unit: editUnit,
      threshold: threshNum,
      supplier: editSupplier,
      location: editLocation,
      sku: editSku,
      description: editDescription,
      status: nextStatus,
    };

    setItems(items.map(item => item.id === selectedItem.id ? updated : item));
    setSelectedItem(updated);
    setIsEditing(false);
  };

  const startEditing = () => {
    if (!selectedItem) return;
    setEditName(selectedItem.name);
    setEditCategory(selectedItem.category);
    setEditStock(selectedItem.stock.toString());
    setEditUnit(selectedItem.unit);
    setEditThreshold(selectedItem.threshold.toString());
    setEditSupplier(selectedItem.supplier);
    setEditLocation(selectedItem.location);
    setEditSku(selectedItem.sku);
    setEditDescription(selectedItem.description);
    setIsEditing(true);
  };

  // Read permission enforcement
  if (!canRead) {
    return (
      <div className="card animate-fade-in" style={{ padding: 40, textAlign: 'center', color: 'var(--accent-red)' }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🔒</div>
        <h2>Access Denied</h2>
        <p style={{ marginTop: 10 }}>Your active role (<strong>{activeRole}</strong>) does not have READ permissions for Inventory Items.</p>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>Please switch roles in the top header selector to Platform Admin or Inventory Officer.</p>
      </div>
    );
  }

  if (selectedItem) {
    return (
      <div>
        <div className="page-header">
          <div>
            <button className="btn" style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }} onClick={() => { setSelectedItem(null); setIsEditing(false); }}>
              ← Back to Inventory List
            </button>
            <h1>📦 Supply Item: {selectedItem.name}</h1>
            <p className="page-subtitle">{isEditing ? 'Editing item specifications and inventory count' : 'Detailed specifications, stock level metrics, and logs'}</p>
          </div>
          {!isEditing && canWrite && (
            <button className="btn btn-primary" onClick={startEditing}>
              ✏️ Edit Item Details
            </button>
          )}
        </div>

        {isEditing ? (
          <form onSubmit={handleEditSubmit} className="full-card" style={{ marginTop: 24, padding: 24 }}>
            <h2 style={{ fontSize: 18, fontWeight: 600, margin: '0 0 20px 0' }}>Edit Item Specifications</h2>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-inv-name">Item Name</label>
                <input
                  id="edit-inv-name"
                  className="form-input"
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-inv-category">Category Group</label>
                <select
                  id="edit-inv-category"
                  className="form-input"
                  value={editCategory}
                  onChange={e => setEditCategory(e.target.value)}
                >
                  <option value="PPE">PPE</option>
                  <option value="Equipment">Equipment</option>
                  <option value="Wound Care">Wound Care</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-inv-sku">Stock SKU Code</label>
                <input
                  id="edit-inv-sku"
                  className="form-input"
                  value={editSku}
                  onChange={e => setEditSku(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-inv-stock">Current Stock Count</label>
                <input
                  id="edit-inv-stock"
                  type="number"
                  min="0"
                  className="form-input"
                  value={editStock}
                  onChange={e => setEditStock(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-inv-unit">Unit of Measure</label>
                <input
                  id="edit-inv-unit"
                  className="form-input"
                  value={editUnit}
                  onChange={e => setEditUnit(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-inv-threshold">Low Stock Threshold</label>
                <input
                  id="edit-inv-threshold"
                  type="number"
                  min="1"
                  className="form-input"
                  value={editThreshold}
                  onChange={e => setEditThreshold(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-inv-location">Storage Location</label>
                <input
                  id="edit-inv-location"
                  className="form-input"
                  value={editLocation}
                  onChange={e => setEditLocation(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="edit-inv-supplier">Primary Supplier</label>
                <input
                  id="edit-inv-supplier"
                  className="form-input"
                  value={editSupplier}
                  onChange={e => setEditSupplier(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group" style={{ marginTop: 12 }}>
              <label className="form-label" htmlFor="edit-inv-desc">Item Specifications Description</label>
              <textarea
                id="edit-inv-desc"
                className="form-input"
                rows={3}
                value={editDescription}
                onChange={e => setEditDescription(e.target.value)}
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
          <div className="grid-2" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24, marginTop: 24 }}>
            <div className="full-card">
              <div className="card-header">
                <h2 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>Item Specifications</h2>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, padding: 24 }}>
                <div className="info-item">
                  <div className="info-label">Stock SKU Code</div>
                  <div className="info-value"><code>{selectedItem.sku}</code></div>
                </div>
                <div className="info-item">
                  <div className="info-label">Asset ID</div>
                  <div className="info-value" style={{ color: 'var(--accent-cyan)' }}>{selectedItem.id}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Category Group</div>
                  <div className="info-value"><span className={`badge ${categoryColors[selectedItem.category] ?? 'badge-gray'}`}>{selectedItem.category}</span></div>
                </div>
                <div className="info-item">
                  <div className="info-label">Status Level</div>
                  <div className="info-value"><span className={`badge ${statusClass[selectedItem.status]}`}>{selectedItem.status}</span></div>
                </div>
                <div className="info-item">
                  <div className="info-label">Current Stock Count</div>
                  <div className="info-value" style={{ fontWeight: 600, fontSize: 16 }}>{selectedItem.stock} {selectedItem.unit}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Low Stock Threshold</div>
                  <div className="info-value">{selectedItem.threshold} units</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Storage location</div>
                  <div className="info-value">{selectedItem.location}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Primary Supplier</div>
                  <div className="info-value">{selectedItem.supplier}</div>
                </div>
              </div>
              <div style={{ padding: '0 24px 24px 24px' }}>
                <hr style={{ border: 'none', borderTop: '1px solid var(--border)', marginBottom: 20 }} />
                <div className="info-label" style={{ marginBottom: 6 }}>Item Specifications Description</div>
                <div className="info-value" style={{ fontSize: 15, lineHeight: 1.5 }}>{selectedItem.description}</div>
              </div>
            </div>

            <div className="full-card">
              <div className="card-header">
                <h2 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>Adjust Stock Levels</h2>
              </div>
              <div style={{ padding: 24 }}>
                <form onSubmit={(e) => {
                  e.preventDefault();
                  if (!adjustQty) return;
                  const qty = parseInt(adjustQty);
                  const nextStock = adjustType === 'add' ? selectedItem.stock + qty : Math.max(0, selectedItem.stock - qty);
                  const nextStatus: InventoryItem['status'] = nextStock <= selectedItem.threshold / 2 ? 'Critical' : nextStock <= selectedItem.threshold ? 'Low Stock' : 'In Stock';
                  
                  const updatedItem = { ...selectedItem, stock: nextStock, status: nextStatus };
                  setItems(items.map(item => item.id === selectedItem.id ? updatedItem : item));
                  setSelectedItem(updatedItem);
                  setAdjustQty('');
                }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="inv-adjust-action-inline">Action</label>
                    <select
                      id="inv-adjust-action-inline"
                      className="form-input"
                      value={adjustType}
                      onChange={e => setAdjustType(e.target.value as 'add' | 'remove')}
                    >
                      <option value="add">Add Stock (Check-in / Purchase)</option>
                      <option value="remove">Remove Stock (Use / Wastage)</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="inv-adjust-qty-inline">Quantity</label>
                    <input
                      id="inv-adjust-qty-inline"
                      type="number"
                      min="1"
                      className="form-input"
                      placeholder="e.g. 50"
                      value={adjustQty}
                      onChange={e => setAdjustQty(e.target.value)}
                      required
                    />
                  </div>
                  <button id="btn-submit-adjust-inline" type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 8 }}>
                    Apply Adjustments
                  </button>
                </form>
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
          <h1>Inventory</h1>
          <p className="page-subtitle">Medical supplies and equipment tracking</p>
        </div>
        {canWrite && (
          <div style={{ display: 'flex', gap: 8 }}>
            <button id="btn-add-item" className="btn btn-primary" onClick={() => setShowAddModal(true)}>
              + Add Item
            </button>
          </div>
        )}
      </div>

      <div className="stats-grid">
        {[
          { label: 'Total Items', value: items.length, color: 'cyan', icon: '📦' },
          { label: 'In Stock', value: items.filter(i => i.status === 'In Stock').length, color: 'green', icon: '✅' },
          { label: 'Low Stock', value: lowStock, color: 'amber', icon: '⚠️' },
          { label: 'Critical', value: critical, color: 'purple', icon: '🚨' },
        ].map(s => (
          <div key={s.label} className={`stat-card ${s.color}`}>
            <div className={`stat-icon ${s.color}`}>{s.icon}</div>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="full-card" style={{ marginTop: 24 }}>
        <div className="card-header" style={{ justifyContent: 'flex-end', gap: 12 }}>
          <select
            id="inv-category-filter"
            className="form-input"
            style={{ width: 160, padding: '6px 12px', height: 'auto', marginBottom: 0 }}
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
          >
            <option value="All">All Categories</option>
            <option value="PPE">PPE</option>
            <option value="Equipment">Equipment</option>
            <option value="Wound Care">Wound Care</option>
          </select>
          <input
            id="inv-search"
            className="form-input"
            style={{ width: 220, padding: '6px 12px' }}
            placeholder="Search inventory…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th onClick={() => handleSort('id')} style={{ cursor: 'pointer', userSelect: 'none' }}>ID{getSortIcon('id')}</th>
              <th onClick={() => handleSort('name')} style={{ cursor: 'pointer', userSelect: 'none' }}>Item Name{getSortIcon('name')}</th>
              <th onClick={() => handleSort('category')} style={{ cursor: 'pointer', userSelect: 'none' }}>Category{getSortIcon('category')}</th>
              <th onClick={() => handleSort('stock')} style={{ cursor: 'pointer', userSelect: 'none' }}>Stock{getSortIcon('stock')}</th>
              <th onClick={() => handleSort('unit')} style={{ cursor: 'pointer', userSelect: 'none' }}>Unit{getSortIcon('unit')}</th>
              <th onClick={() => handleSort('threshold')} style={{ cursor: 'pointer', userSelect: 'none' }}>Threshold{getSortIcon('threshold')}</th>
              <th onClick={() => handleSort('supplier')} style={{ cursor: 'pointer', userSelect: 'none' }}>Supplier{getSortIcon('supplier')}</th>
              <th onClick={() => handleSort('status')} style={{ cursor: 'pointer', userSelect: 'none' }}>Status{getSortIcon('status')}</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {processedItems.map(item => (
              <tr key={item.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedItem(item)}>
                <td style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>{item.id}</td>
                <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{item.name}</td>
                <td><span className={`badge ${categoryColors[item.category] ?? 'badge-gray'}`}>{item.category}</span></td>
                <td style={{
                  fontWeight: 700,
                  color: item.status === 'Critical' ? 'var(--accent-red)' :
                    item.status === 'Low Stock' ? 'var(--accent-amber)' : 'var(--accent-green)'
                }}>{item.stock}</td>
                <td>{item.unit}</td>
                <td style={{ color: 'var(--text-muted)' }}>{item.threshold}</td>
                <td>{item.supplier}</td>
                <td><span className={`badge ${statusClass[item.status]}`}>{item.status}</span></td>
                <td>
                  <button 
                    className="btn btn-primary"
                    style={{ padding: '4px 8px', fontSize: 11 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedItem(item);
                    }}
                  >
                    Adjust Stock
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {processedItems.length === 0 && (
          <div className="empty-state">
            <div className="empty-state-icon">📦</div>
            <div className="empty-state-title">No items found</div>
            <div className="empty-state-text">Try a different search or filter</div>
          </div>
        )}
      </div>

      {/* Add Item Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-container" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">📦 Add New Stock Item</span>
              <span className="modal-close" onClick={() => setShowAddModal(false)}>&times;</span>
            </div>
            <form onSubmit={handleCreateItem}>
              <div className="modal-body">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="inv-name-input">Item Name</label>
                  <input
                    id="inv-name-input"
                    className="form-input"
                    placeholder="e.g. Surgical Scalpels"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="inv-category-input">Category</label>
                  <select
                    id="inv-category-input"
                    className="form-input"
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                  >
                    <option value="PPE">PPE (Personal Protective Equipment)</option>
                    <option value="Equipment">Equipment / Instruments</option>
                    <option value="Wound Care">Wound Care</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="inv-sku-input">SKU Code</label>
                  <input
                    id="inv-sku-input"
                    className="form-input"
                    placeholder="e.g. SKU-SCP-01"
                    value={sku}
                    onChange={e => setSku(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="inv-stock-input">Initial Stock Level</label>
                  <input
                    id="inv-stock-input"
                    type="number"
                    min="0"
                    className="form-input"
                    placeholder="e.g. 100"
                    value={stock}
                    onChange={e => setStock(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="inv-unit-input">Unit of Measure</label>
                  <input
                    id="inv-unit-input"
                    className="form-input"
                    placeholder="e.g. Units, Pairs, Rolls"
                    value={unit}
                    onChange={e => setUnit(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="inv-threshold-input">Low-Stock Alert Level</label>
                  <input
                    id="inv-threshold-input"
                    type="number"
                    min="1"
                    className="form-input"
                    value={threshold}
                    onChange={e => setThreshold(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="inv-location-input">Warehouse Storage Location</label>
                  <input
                    id="inv-location-input"
                    className="form-input"
                    placeholder="e.g. Section B, Shelf 4"
                    value={location}
                    onChange={e => setLocation(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="inv-supplier-input">Preferred Supplier</label>
                  <input
                    id="inv-supplier-input"
                    className="form-input"
                    placeholder="Supplier name..."
                    value={supplier}
                    onChange={e => setSupplier(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="inv-desc-input">Description / Specs</label>
                  <textarea
                    id="inv-desc-input"
                    className="form-input"
                    rows={2}
                    placeholder="Describe item technical specifications..."
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button id="btn-save-new-inv-item" type="submit" className="btn btn-primary">Save Item</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
