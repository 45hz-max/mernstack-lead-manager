import React, { useState, useEffect } from 'react';

const API = 'http://localhost:5000/api';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')));

  if (!token) {
    return <Login setToken={setToken} setUser={setUser} />;
  }
  return <Dashboard setToken={setToken} user={user} />;
}

function Login({ setToken, setUser }) {
  const [isLogin, setIsLogin] = useState(true);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const endpoint = isLogin ? '/auth/login' : '/auth/register';
    try {
      const res = await fetch(API + endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        setToken(data.token);
        setUser(data.user);
      } else {
        setError(data.msg);
      }
    } catch {
      setError('Server error');
    }
  };

  return (
    <div className="container">
      <div className="auth-box">
        <h2>{isLogin ? 'Login' : 'Register'}</h2>
        {error && <div className="error">{error}</div>}
        <form onSubmit={handleSubmit}>
          {!isLogin && <input type="text" placeholder="Full Name" required onChange={(e) => setForm({...form, name: e.target.value})} />}
          <input type="email" placeholder="Email Address" required onChange={(e) => setForm({...form, email: e.target.value})} />
          <input type="password" placeholder="Password" required onChange={(e) => setForm({...form, password: e.target.value})} />
          <button type="submit">{isLogin ? 'Sign In' : 'Create Account'}</button>
        </form>
        <p onClick={() => setIsLogin(!isLogin)}>
          {isLogin ? 'Need an account? Register' : 'Already have an account? Login'}
        </p>
      </div>
    </div>
  );
}

function Dashboard({ setToken, user }) {
  const [leads, setLeads] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [newLead, setNewLead] = useState({ name: '', email: '', phone: '', assignedTo: '' });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchLeads = async () => {
    const token = localStorage.getItem('token');
    const res = await fetch(API + '/leads', { headers: { 'x-auth-token': token } });
    const data = await res.json();
    setLeads(data.leads || []);
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  const addLead = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    await fetch(API + '/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-auth-token': token },
      body: JSON.stringify(newLead)
    });
    setNewLead({ name: '', email: '', phone: '', assignedTo: '' });
    setShowForm(false);
    fetchLeads();
  };

  const updateStatus = async (id, status) => {
    const token = localStorage.getItem('token');
    await fetch(API + `/leads/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-auth-token': token },
      body: JSON.stringify({ status })
    });
    fetchLeads();
  };

  const deleteLead = async (id) => {
    const token = localStorage.getItem('token');
    await fetch(API + `/leads/${id}`, { method: 'DELETE', headers: { 'x-auth-token': token } });
    fetchLeads();
  };

  const filteredLeads = leads.filter(lead => {
    const matchSearch = lead.name?.toLowerCase().includes(search.toLowerCase()) ||
                        lead.email?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || lead.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const stats = {
    total: leads.length,
    new: leads.filter(l => l.status === 'new').length,
    contacted: leads.filter(l => l.status === 'contacted').length,
    converted: leads.filter(l => l.status === 'converted').length
  };

  return (
    <div className="dashboard">
      <div className="header">
        <h1>Lead Manager Dashboard</h1>
        <div className="user-info">
          <span>👋 Welcome, {user?.name}</span>
          <button className="logout-btn" onClick={() => { localStorage.clear(); setToken(null); }}>Logout</button>
        </div>
      </div>

      <div className="stats">
        <div className="stat-card">📊 Total: {stats.total}</div>
        <div className="stat-card new">🆕 New: {stats.new}</div>
        <div className="stat-card contacted">📞 Contacted: {stats.contacted}</div>
        <div className="stat-card converted">✅ Converted: {stats.converted}</div>
      </div>

      <button className="add-btn" onClick={() => setShowForm(true)}>+ Add New Lead</button>

      {showForm && (
        <div className="modal">
          <div className="modal-content">
            <h3>Add New Lead</h3>
            <form onSubmit={addLead}>
              <input type="text" placeholder="Full Name" required value={newLead.name} onChange={(e) => setNewLead({...newLead, name: e.target.value})} />
              <input type="email" placeholder="Email Address" required value={newLead.email} onChange={(e) => setNewLead({...newLead, email: e.target.value})} />
              <input type="tel" placeholder="Phone Number" required value={newLead.phone} onChange={(e) => setNewLead({...newLead, phone: e.target.value})} />
              <input type="text" placeholder="Assign To (Person)" value={newLead.assignedTo} onChange={(e) => setNewLead({...newLead, assignedTo: e.target.value})} />
              <div className="modal-buttons">
                <button type="submit">Save Lead</button>
                <button type="button" className="cancel" onClick={() => setShowForm(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="filters">
        <input type="text" placeholder="🔍 Search by name or email..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All Status</option>
          <option value="new">New</option>
          <option value="contacted">Contacted</option>
          <option value="converted">Converted</option>
        </select>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr><th>Name</th><th>Email</th><th>Phone</th><th>Assigned To</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {filteredLeads.map(lead => (
              <tr key={lead._id}>
                <td>{lead.name}</td><td>{lead.email}</td><td>{lead.phone}</td><td>{lead.assignedTo || '-'}</td>
                <td>
                  <select value={lead.status} onChange={(e) => updateStatus(lead._id, e.target.value)}>
                    <option value="new">New</option><option value="contacted">Contacted</option><option value="converted">Converted</option>
                  </select>
                </td>
                <td><button className="delete-btn" onClick={() => deleteLead(lead._id)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default App;