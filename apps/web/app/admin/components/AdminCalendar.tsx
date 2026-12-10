'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Appointment } from '../../types';
import { CONFIG } from '../../config';


export default function AdminCalendar() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  // Helper: convert any date to local YYYY-MM-DD (avoids UTC timezone shift)
  const toLocalDateStr = (d: Date): string => {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  // Extract YYYY-MM-DD from bookingDate string
  // Since the DB now returns booking_date::TEXT, it's always "YYYY-MM-DD" — no UTC shift.
  const extractLocalDate = (bookingDate: string): string => {
    if (!bookingDate) return '';
    // Plain YYYY-MM-DD string (from booking_date::TEXT cast) — use as-is
    if (/^\d{4}-\d{2}-\d{2}$/.test(bookingDate)) return bookingDate;
    // Fallback: old UTC ISO timestamps — extract local date
    const d = new Date(bookingDate);
    if (isNaN(d.getTime())) return bookingDate.split('T')[0];
    return toLocalDateStr(d);
  };


  const [selectedDate, setSelectedDate] = useState<string>(toLocalDateStr(new Date()));
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'confirmed' | 'completed' | 'cancelled'>('all');
  
  // Manual booking modal state
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualForm, setManualForm] = useState({
    name: '',
    email: '',
    date: toLocalDateStr(new Date()),
    time: '10:00 AM',
    notes: 'Manually added by Admin'
  });
  const [isSubmittingManual, setIsSubmittingManual] = useState(false);
  const [manualError, setManualError] = useState('');

  const fetchAppointments = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`${CONFIG.API_URL}/api/v1/appointments`);
      const data = await res.json();
      if (data.success && Array.isArray(data.appointments)) {
        setAppointments(data.appointments);
      }
    } catch (err) {
      console.error('Failed to fetch appointments:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const handleUpdateStatus = async (id: string, status: 'confirmed' | 'completed' | 'cancelled') => {
    try {
      const res = await fetch(`${CONFIG.API_URL}/api/v1/appointments/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        setAppointments(prev =>
          prev.map(item => (item.id === id ? { ...item, status } : item))
        );
      }
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const handleDeleteAppointment = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to remove booking for ${name}?`)) return;

    try {
      const res = await fetch(`${CONFIG.API_URL}/api/v1/appointments/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setAppointments(prev => prev.filter(item => item.id !== id));
      }
    } catch (err) {
      console.error('Failed to delete appointment:', err);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setManualError('');
    try {
      setIsSubmittingManual(true);
      const res = await fetch(`${CONFIG.API_URL}/api/v1/appointments/book`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(manualForm)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setShowManualModal(false);
        setManualForm({
          name: '',
          email: '',
          date: toLocalDateStr(new Date()),
          time: '10:00 AM',
          notes: 'Manually added by Admin'
        });
        fetchAppointments();
      } else {
        setManualError(data.message || 'Failed to add appointment.');
      }
    } catch (err: any) {
      setManualError(err.message || 'Network error occurred.');
    } finally {
      setIsSubmittingManual(false);
    }
  };

  // Calendar Days Calculation
  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (year: number, month: number) => {
    return new Date(year, month, 1).getDay();
  };

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  const prevMonthDays = new Date(year, month, 0).getDate();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const handlePrevMonth = () => {
    setCurrentMonth(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(new Date(year, month + 1, 1));
  };

  const handleToday = () => {
    const today = new Date();
    setCurrentMonth(today);
    setSelectedDate(toLocalDateStr(today));
  };

  // Group appointments by LOCAL date (fixes UTC timezone shift bug)
  const appointmentsByDate: Record<string, Appointment[]> = {};
  appointments.forEach(app => {
    const dateStr = extractLocalDate(app.bookingDate as string);
    if (dateStr) {
      if (!appointmentsByDate[dateStr]) appointmentsByDate[dateStr] = [];
      appointmentsByDate[dateStr].push(app);
    }
  });

  const filteredAppointments = appointments.filter(app => {
    const matchesSearch =
      app.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (app.notes && app.notes.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus = filterStatus === 'all' || app.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const dayAppointments = (appointmentsByDate[selectedDate] || []).filter(app => {
    const matchesStatus = filterStatus === 'all' || app.status === filterStatus;
    const matchesSearch =
      app.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.email.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  // Metric stats
  const totalBookings = appointments.length;
  const confirmedCount = appointments.filter(a => a.status === 'confirmed').length;
  const completedCount = appointments.filter(a => a.status === 'completed').length;

  return (
    <div>
      {/* Metrics Summary Row */}
      <div className="admin-metrics-grid">
        <div className="glass-panel" style={{ padding: '20px', borderRadius: '16px' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Total Calls Booked
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: '700', color: '#ffffff', marginTop: '6px' }}>
            {totalBookings}
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '20px', borderRadius: '16px', borderLeft: '4px solid #6366f1' }}>
          <div style={{ fontSize: '0.8rem', color: '#a5b4fc', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Upcoming / Confirmed
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: '700', color: '#a5b4fc', marginTop: '6px' }}>
            {confirmedCount}
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '20px', borderRadius: '16px', borderLeft: '4px solid #10b981' }}>
          <div style={{ fontSize: '0.8rem', color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Completed Calls
          </div>
          <div style={{ fontSize: '1.8rem', fontWeight: '700', color: '#34d399', marginTop: '6px' }}>
            {completedCount}
          </div>
        </div>
      </div>

      {/* Header Controls Bar */}
      <div className="glass-panel admin-controls-bar">
        <div className="admin-month-nav">
          <h2 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#ffffff' }}>
            {monthNames[month]} {year}
          </h2>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button onClick={handlePrevMonth} className="btn-secondary" style={{ padding: '6px 12px', fontSize: '0.85rem' }}>
              ◀ Prev
            </button>
            <button onClick={handleToday} className="btn-secondary" style={{ padding: '6px 12px', fontSize: '0.85rem' }}>
              Today
            </button>
            <button onClick={handleNextMonth} className="btn-secondary" style={{ padding: '6px 12px', fontSize: '0.85rem' }}>
              Next ▶
            </button>
          </div>
        </div>

        {/* Filter & Search Controls */}
        <div className="admin-filter-group">
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value as any)}
            style={{
              background: 'rgba(15, 23, 42, 0.7)',
              border: '1px solid var(--border-color)',
              color: '#ffffff',
              borderRadius: '10px',
              padding: '8px 14px',
              fontSize: '0.85rem',
              outline: 'none'
            }}
          >
            <option value="all">All Statuses</option>
            <option value="confirmed">Confirmed Only</option>
            <option value="completed">Completed Only</option>
            <option value="cancelled">Cancelled Only</option>
          </select>

          <input
            type="text"
            placeholder="Search by client name or email..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{
              background: 'rgba(15, 23, 42, 0.7)',
              border: '1px solid var(--border-color)',
              color: '#ffffff',
              borderRadius: '10px',
              padding: '8px 14px',
              fontSize: '0.85rem',
              outline: 'none'
            }}
          />

          <button
            onClick={() => setShowManualModal(true)}
            className="btn-primary"
            style={{ padding: '8px 16px', fontSize: '0.85rem' }}
          >
            + Add Call
          </button>
        </div>
      </div>

      {/* Main Grid: Visual Calendar (Left) & Day Schedule Details (Right) */}
      <div className="admin-calendar-split">

        
        {/* Visual Month Calendar View */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          {/* Day Headers */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', textAlign: 'center', fontWeight: '700', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
            <div>SUN</div>
            <div>MON</div>
            <div>TUE</div>
            <div>WED</div>
            <div>THU</div>
            <div>FRI</div>
            <div>SAT</div>
          </div>

          {/* Calendar Grid Cells */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '8px' }}>
            {/* Empty padding cells before 1st day */}
            {Array.from({ length: firstDay }).map((_, idx) => {
              const dayNum = prevMonthDays - firstDay + idx + 1;
              return (
                <div
                  key={`prev-${idx}`}
                  style={{
                    padding: '12px 6px',
                    borderRadius: '12px',
                    opacity: 0.3,
                    textAlign: 'center',
                    fontSize: '0.85rem',
                    color: 'var(--text-muted)'
                  }}
                >
                  {dayNum}
                </div>
              );
            })}

            {/* Days of Current Month */}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
              const callsOnDay = appointmentsByDate[dateStr] || [];
              const isSelected = selectedDate === dateStr;
              const isToday = dateStr === toLocalDateStr(new Date());

              return (
                <div
                  key={`day-${dayNum}`}
                  onClick={() => setSelectedDate(dateStr)}
                  className="admin-calendar-cell"
                  style={{
                    background: isSelected
                      ? 'var(--accent-gradient)'
                      : isToday
                      ? 'rgba(99, 102, 241, 0.15)'
                      : callsOnDay.length > 0
                      ? 'rgba(30, 41, 59, 0.7)'
                      : 'transparent',
                    border: isSelected
                      ? '1px solid #6366f1'
                      : isToday
                      ? '1px solid rgba(99, 102, 241, 0.5)'
                      : '1px solid rgba(255, 255, 255, 0.05)'
                  }}
                >
                  <div style={{
                    fontSize: '0.9rem',
                    fontWeight: isSelected || isToday ? '700' : '500',
                    color: isSelected ? '#ffffff' : isToday ? '#a5b4fc' : '#e2e8f0'
                  }}>
                    {dayNum}
                  </div>


                  {/* Indicator Badges for Calls */}
                  {callsOnDay.length > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '3px', marginTop: '6px' }}>
                      {callsOnDay.slice(0, 3).map((call, cIdx) => (
                        <div
                          key={cIdx}
                          style={{
                            width: '6px',
                            height: '6px',
                            borderRadius: '50%',
                            background:
                              call.status === 'completed'
                                ? '#34d399'
                                : call.status === 'cancelled'
                                ? '#f87171'
                                : '#a5b4fc'
                          }}
                        />
                      ))}
                      {callsOnDay.length > 3 && (
                        <span style={{ fontSize: '0.6rem', color: '#a5b4fc' }}>+{callsOnDay.length - 3}</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Day Schedule / Call Details Panel */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#ffffff' }}>
                Calls for {new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {dayAppointments.length} call{dayAppointments.length !== 1 ? 's' : ''} scheduled
              </p>
            </div>
          </div>

          {isLoading ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Loading appointments...
            </div>
          ) : dayAppointments.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', background: 'rgba(15, 23, 42, 0.4)', borderRadius: '16px', border: '1px border-color' }}>
              <div style={{ fontSize: '2rem', marginBottom: '8px', opacity: 0.7 }}>📅</div>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>No calls scheduled on this date.</p>
              <button
                onClick={() => {
                  setManualForm(prev => ({ ...prev, date: selectedDate }));
                  setShowManualModal(true);
                }}
                className="btn-secondary"
                style={{ marginTop: '12px', padding: '6px 14px', fontSize: '0.8rem' }}
              >
                + Schedule Call for this Day
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '520px', overflowY: 'auto', paddingRight: '4px' }}>
              {dayAppointments.map((app) => (
                <div
                  key={app.id}
                  style={{
                    background: 'rgba(15, 23, 42, 0.6)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '16px',
                    padding: '18px',
                    position: 'relative'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                    <div>
                      <h4 style={{ fontSize: '1rem', fontWeight: '700', color: '#ffffff' }}>{app.name}</h4>
                      <a href={`mailto:${app.email}`} style={{ fontSize: '0.82rem', color: '#a5b4fc', textDecoration: 'none' }}>
                        ✉️ {app.email}
                      </a>
                    </div>

                    <span style={{
                      padding: '4px 10px',
                      borderRadius: '12px',
                      fontSize: '0.72rem',
                      fontWeight: '600',
                      textTransform: 'uppercase',
                      background:
                        app.status === 'completed'
                          ? 'rgba(16, 185, 129, 0.15)'
                          : app.status === 'cancelled'
                          ? 'rgba(239, 68, 68, 0.15)'
                          : 'rgba(99, 102, 241, 0.15)',
                      color:
                        app.status === 'completed'
                          ? '#34d399'
                          : app.status === 'cancelled'
                          ? '#f87171'
                          : '#a5b4fc',
                      border: `1px solid ${
                        app.status === 'completed'
                          ? 'rgba(16, 185, 129, 0.3)'
                          : app.status === 'cancelled'
                          ? 'rgba(239, 68, 68, 0.3)'
                          : 'rgba(99, 102, 241, 0.3)'
                      }`
                    }}>
                      {app.status}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '0.85rem', color: '#ffffff', margin: '12px 0 4px' }}>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>🕒 Time: </span>
                      <strong style={{ color: '#ffffff' }}>{app.bookingTime}</strong>
                    </div>
                  </div>

                  {/* Timezone badge — shows user's local timezone */}
                  <div style={{ marginBottom: '10px' }}>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '0.72rem',
                      color: '#fbbf24',
                      background: 'rgba(251, 191, 36, 0.1)',
                      border: '1px solid rgba(251, 191, 36, 0.25)',
                      borderRadius: '8px',
                      padding: '3px 9px',
                      fontWeight: '600'
                    }}>
                      🌍 {app.userTimezone
                        ? app.userTimezone.replace('_', ' ').split('/').pop() + ' Time (' + app.userTimezone + ')'
                        : 'User\'s Local Time'}
                    </span>
                  </div>


                  {app.meetLink && (
                    <div style={{ margin: '12px 0 14px' }}>
                      <a
                        href={app.meetLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(6, 182, 212, 0.2) 100%)',
                          border: '1px solid rgba(16, 185, 129, 0.4)',
                          color: '#34d399',
                          padding: '8px 14px',
                          borderRadius: '10px',
                          fontSize: '0.82rem',
                          fontWeight: '700',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          textDecoration: 'none',
                          boxShadow: '0 2px 10px rgba(16, 185, 129, 0.15)',
                          transition: 'all 0.2s ease'
                        }}
                      >
                        Join Google Meet
                      </a>
                    </div>
                  )}

                  {app.notes && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', background: 'rgba(0,0,0,0.2)', padding: '8px 12px', borderRadius: '8px', marginBottom: '14px' }}>
                      📝 {app.notes}
                    </div>
                  )}


                  {/* Action buttons */}
                  <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '10px' }}>
                    {app.status === 'confirmed' && (
                      <button
                        onClick={() => handleUpdateStatus(app.id, 'completed')}
                        style={{
                          background: 'rgba(16, 185, 129, 0.15)',
                          border: '1px solid rgba(16, 185, 129, 0.3)',
                          color: '#34d399',
                          padding: '4px 10px',
                          borderRadius: '8px',
                          fontSize: '0.75rem',
                          cursor: 'pointer',
                          fontWeight: '600'
                        }}
                      >
                        ✓ Mark Completed
                      </button>
                    )}

                    {app.status !== 'cancelled' && (
                      <button
                        onClick={() => handleUpdateStatus(app.id, 'cancelled')}
                        style={{
                          background: 'rgba(245, 158, 11, 0.15)',
                          border: '1px solid rgba(245, 158, 11, 0.3)',
                          color: '#fbbf24',
                          padding: '4px 10px',
                          borderRadius: '8px',
                          fontSize: '0.75rem',
                          cursor: 'pointer',
                          fontWeight: '600'
                        }}
                      >
                        Cancel Call
                      </button>
                    )}

                    <button
                      onClick={() => handleDeleteAppointment(app.id, app.name)}
                      style={{
                        background: 'rgba(239, 68, 68, 0.1)',
                        border: '1px solid rgba(239, 68, 68, 0.25)',
                        color: '#f87171',
                        padding: '4px 10px',
                        borderRadius: '8px',
                        fontSize: '0.75rem',
                        cursor: 'pointer',
                        fontWeight: '600'
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Manual Booking Modal */}
      {showManualModal && (
        <div className="admin-modal-overlay">
          <div className="glass-panel admin-modal-box">
            <h3 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#ffffff', marginBottom: '16px' }}>
              ➕ Schedule a Call Manually
            </h3>


            {manualError && (
              <div style={{ padding: '10px 14px', borderRadius: '8px', background: 'rgba(239,68,68,0.15)', color: '#f87171', fontSize: '0.85rem', marginBottom: '14px' }}>
                ⚠️ {manualError}
              </div>
            )}

            <form onSubmit={handleManualSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Client Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sarah Connor"
                  value={manualForm.name}
                  onChange={e => setManualForm(p => ({ ...p, name: e.target.value }))}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid var(--border-color)', color: '#fff', fontSize: '0.9rem', outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Client Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="sarah@example.com"
                  value={manualForm.email}
                  onChange={e => setManualForm(p => ({ ...p, email: e.target.value }))}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid var(--border-color)', color: '#fff', fontSize: '0.9rem', outline: 'none' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Booking Date</label>
                  <input
                    type="date"
                    required
                    value={manualForm.date}
                    onChange={e => setManualForm(p => ({ ...p, date: e.target.value }))}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid var(--border-color)', color: '#fff', fontSize: '0.9rem', outline: 'none' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Time Slot</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 03:00 PM"
                    value={manualForm.time}
                    onChange={e => setManualForm(p => ({ ...p, time: e.target.value }))}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid var(--border-color)', color: '#fff', fontSize: '0.9rem', outline: 'none' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Notes / Project Topic</label>
                <textarea
                  rows={2}
                  value={manualForm.notes}
                  onChange={e => setManualForm(p => ({ ...p, notes: e.target.value }))}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', background: 'rgba(15, 23, 42, 0.8)', border: '1px solid var(--border-color)', color: '#fff', fontSize: '0.9rem', outline: 'none', resize: 'none' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="btn-secondary"
                  style={{ padding: '10px 20px', fontSize: '0.85rem' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingManual}
                  className="btn-primary"
                  style={{ padding: '10px 20px', fontSize: '0.85rem' }}
                >
                  {isSubmittingManual ? 'Booking...' : 'Book Call'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
