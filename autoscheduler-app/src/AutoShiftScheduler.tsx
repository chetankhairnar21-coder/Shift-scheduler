import React, { useState, useEffect } from 'react';
import { Calendar, Users, Settings, History, FileText, Plus, Edit3, Save, X, Trash2 } from 'lucide-react';

const AutoShiftScheduler = () => {
  // State management
  const [currentTab, setCurrentTab] = useState('schedule');
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [editMode, setEditMode] = useState(false);
  const [operators, setOperators] = useState([
    { id: 1, empId: 'EMP001', name: 'John Doe', fixedShift: null, fixedOff: null },
    { id: 2, empId: 'EMP002', name: 'Jane Smith', fixedShift: null, fixedOff: null },
    { id: 3, empId: 'EMP003', name: 'Mike Johnson', fixedShift: null, fixedOff: null },
    { id: 4, empId: 'EMP004', name: 'Sarah Wilson', fixedShift: null, fixedOff: null }
  ]);
  const [holidays, setHolidays] = useState([
    { id: 1, date: '2025-08-15', name: 'Independence Day', type: 'National' },
    { id: 2, date: '2025-08-26', name: 'Janmashtami', type: 'Religious' }
  ]);
  const [scheduleHistory, setScheduleHistory] = useState([]);
  const [currentSchedule, setCurrentSchedule] = useState({});
  const [scheduleName, setScheduleName] = useState('Impregnation Shift Schedule');
  const [reportOperator, setReportOperator] = useState('');
  const [reportMonth, setReportMonth] = useState('2025-08');

  const rotationPattern = ['III', 'OFF', 'II', 'OFF', 'I', 'OFF', 'OFF'];

  // Utility functions
  const getCurrentSaturday = () => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const diff = dayOfWeek === 6 ? 0 : dayOfWeek === 0 ? -1 : 6 - dayOfWeek;
    const saturday = new Date(today);
    saturday.setDate(today.getDate() + diff);
    return saturday;
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', { 
      weekday: 'short', 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const getWeekDates = (startDate) => {
    const dates = [];
    const days = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    
    for (let i = 0; i < 7; i++) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      dates.push({
        date: date,
        day: days[i],
        dateString: date.toISOString().split('T')[0]
      });
    }
    return dates;
  };

  const getShiftClass = (assignment) => {
    if (assignment === 'OFF') return 'bg-gray-100 text-gray-600';
    if (assignment.includes('I')) return 'bg-blue-100 text-blue-800';
    if (assignment.includes('II')) return 'bg-green-100 text-green-800';
    if (assignment.includes('III')) return 'bg-purple-100 text-purple-800';
    return 'bg-gray-100 text-gray-600';
  };

  // Generate rotation schedule
  const generateRotationSchedule = () => {
    const weekDates = getWeekDates(currentWeek);
    const rotatingOperators = operators.filter(op => !op.fixedShift && !op.fixedOff);
    const newSchedule = {};

    weekDates.forEach((dateInfo, dayIndex) => {
      newSchedule[dateInfo.dateString] = {};
      
      // Handle fixed shifts and offs first
      operators.forEach(operator => {
        if (operator.fixedShift) {
          newSchedule[dateInfo.dateString][operator.id] = operator.fixedShift;
        } else if (operator.fixedOff && operator.fixedOff === dateInfo.day) {
          newSchedule[dateInfo.dateString][operator.id] = 'OFF';
        }
      });

      // Handle rotating operators
      rotatingOperators.forEach((operator, opIndex) => {
        if (!newSchedule[dateInfo.dateString][operator.id]) {
          const rotationIndex = (dayIndex + opIndex * 2) % rotationPattern.length;
          newSchedule[dateInfo.dateString][operator.id] = rotationPattern[rotationIndex];
        }
      });

      // Check for holidays
      const holiday = holidays.find(h => h.date === dateInfo.dateString);
      if (holiday) {
        Object.keys(newSchedule[dateInfo.dateString]).forEach(opId => {
          if (newSchedule[dateInfo.dateString][opId] !== 'OFF') {
            newSchedule[dateInfo.dateString][opId] += ' (PH)';
          }
        });
      }
    });

    setCurrentSchedule(newSchedule);
  };

  // Initialize current week to Saturday on component mount
  useEffect(() => {
    setCurrentWeek(getCurrentSaturday());
  }, []);

  // Generate schedule when dependencies change
  useEffect(() => {
    if (currentWeek) {
      generateRotationSchedule();
    }
  }, [currentWeek, operators, holidays]);

  // Schedule functions
  const changeWeek = (direction) => {
    const newWeek = new Date(currentWeek);
    newWeek.setDate(currentWeek.getDate() + (direction * 7));
    setCurrentWeek(newWeek);
  };

  const toggleEditMode = () => {
    setEditMode(!editMode);
  };

  const saveSchedule = () => {
    const scheduleData = {
      id: Date.now(),
      weekStart: new Date(currentWeek),
      schedule: {...currentSchedule},
      createdAt: new Date(),
      operators: [...operators]
    };
    
    setScheduleHistory([...scheduleHistory, scheduleData]);
    setEditMode(false);
    alert('Schedule saved successfully!');
  };

  const updateScheduleAssignment = (operatorId, dateString, assignment) => {
    const isHoliday = holidays.find(h => h.date === dateString);
    const newSchedule = {...currentSchedule};
    if (!newSchedule[dateString]) {
      newSchedule[dateString] = {};
    }
    newSchedule[dateString][operatorId] = assignment + (isHoliday && assignment !== 'OFF' ? ' (PH)' : '');
    setCurrentSchedule(newSchedule);
  };

  // Operator management
  const addOperator = () => {
    const newId = Math.max(...operators.map(o => o.id), 0) + 1;
    setOperators([...operators, {
      id: newId,
      empId: `EMP${String(newId).padStart(3, '0')}`,
      name: '',
      fixedShift: null,
      fixedOff: null
    }]);
  };

  const updateOperator = (id, field, value) => {
    setOperators(operators.map(op => 
      op.id === id ? { ...op, [field]: value === '' ? null : value } : op
    ));
  };

  const deleteOperator = (id) => {
    if (window.confirm('Are you sure you want to delete this operator?')) {
      setOperators(operators.filter(op => op.id !== id));
    }
  };

  // Holiday management
  const addHoliday = () => {
    const newId = Math.max(...holidays.map(h => h.id), 0) + 1;
    setHolidays([...holidays, {
      id: newId,
      date: '',
      name: '',
      type: 'National'
    }]);
  };

  const updateHoliday = (id, field, value) => {
    setHolidays(holidays.map(h => 
      h.id === id ? { ...h, [field]: value } : h
    ));
  };

  const deleteHoliday = (id) => {
    if (window.confirm('Are you sure you want to delete this holiday?')) {
      setHolidays(holidays.filter(h => h.id !== id));
    }
  };

  const loadHistorySchedule = (historyId) => {
    const history = scheduleHistory.find(h => h.id === historyId);
    if (history) {
      setCurrentWeek(new Date(history.weekStart));
      setCurrentSchedule({...history.schedule});
      setOperators([...history.operators]);
      setCurrentTab('schedule');
    }
  };

  // Reports
  const generateOffReport = () => {
    if (!reportOperator) return null;

    const operator = operators.find(op => op.id === parseInt(reportOperator));
    const [year, month] = reportMonth.split('-');
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);
    const totalDaysInMonth = endDate.getDate();
    
    const offDays = [];
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dateString = d.toISOString().split('T')[0];
      const assignment = currentSchedule[dateString]?.[operator.id];
      if (assignment === 'OFF' || !assignment) {
        offDays.push({
          date: new Date(d),
          day: d.toLocaleDateString('en-US', { weekday: 'long' })
        });
      }
    }

    return {
      operator,
      month: new Date(reportMonth + '-01').toLocaleDateString('en-US', { 
        month: 'long', 
        year: 'numeric' 
      }),
      totalDays: totalDaysInMonth,
      offDays: offDays,
      workingDays: totalDaysInMonth - offDays.length
    };
  };

  // Tab content renderers
  const renderScheduleTab = () => {
    const weekDates = getWeekDates(currentWeek);
    const endDate = new Date(currentWeek);
    endDate.setDate(currentWeek.getDate() + 6);

    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
          <div>
            <h2 className="text-2xl font-bold">{scheduleName}</h2>
            <p className="text-gray-600">{formatDate(currentWeek)} - {formatDate(endDate)}</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button onClick={() => changeWeek(-1)} className="btn">← Previous Week</button>
            <button onClick={() => changeWeek(1)} className="btn">Next Week →</button>
            <button 
              onClick={toggleEditMode} 
              className={editMode ? "btn-danger" : "btn-primary"}
            >
              {editMode ? <><X className="w-4 h-4" /> Cancel Edit</> : <><Edit3 className="w-4 h-4" /> Edit Schedule</>}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse bg-white rounded-lg overflow-hidden">
            <thead>
              <tr>
                <th className="p-3 text-left bg-gray-50 font-semibold">Operator</th>
                {weekDates.map((dateInfo, index) => {
                  const holiday = holidays.find(h => h.date === dateInfo.dateString);
                  return (
                    <th key={index} className="p-3 text-center bg-gray-50 font-semibold min-w-24">
                      {dateInfo.day}<br />
                      <span className="text-xs">{dateInfo.date.getDate()}</span>
                      {holiday && <br />}
                      {holiday && <span className="text-red-600 text-xs font-semibold">PH</span>}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {operators.map(operator => (
                <tr key={operator.id} className="border-b">
                  <td className="p-3">
                    <div><strong>{operator.name}</strong></div>
                    <div className="text-sm text-gray-600">{operator.empId}</div>
                  </td>
                  {weekDates.map((dateInfo, dayIndex) => {
                    const assignment = currentSchedule[dateInfo.dateString]?.[operator.id] || 'OFF';
                    return (
                      <td key={dayIndex} className="p-3 text-center">
                        {editMode ? (
                          <select 
                            value={assignment.replace(' (PH)', '')} 
                            onChange={(e) => updateScheduleAssignment(operator.id, dateInfo.dateString, e.target.value)}
                            className="w-full p-1 border rounded text-center"
                          >
                            <option value="I">I</option>
                            <option value="II">II</option>
                            <option value="III">III</option>
                            <option value="OFF">OFF</option>
                          </select>
                        ) : (
                          <span className={`inline-block px-2 py-1 rounded text-xs font-semibold ${getShiftClass(assignment)}`}>
                            {assignment}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {editMode && (
          <div className="mt-4 text-right">
            <button onClick={saveSchedule} className="btn-success">
              <Save className="w-4 h-4" />
              Save Schedule
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderOperatorsTab = () => (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Operator Master</h2>
        <button onClick={addOperator} className="btn-primary">
          <Plus className="w-4 h-4" />
          Add Operator
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="p-3 text-left">Employee ID</th>
              <th className="p-3 text-left">Name</th>
              <th className="p-3 text-left">Fixed Shift</th>
              <th className="p-3 text-left">Fixed Off Day</th>
              <th className="p-3 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {operators.map(operator => (
              <tr key={operator.id} className="border-b">
                <td className="p-3">
                  <input 
                    type="text" 
                    value={operator.empId} 
                    onChange={(e) => updateOperator(operator.id, 'empId', e.target.value)}
                    className="w-full p-2 border rounded"
                  />
                </td>
                <td className="p-3">
                  <input 
                    type="text" 
                    value={operator.name} 
                    onChange={(e) => updateOperator(operator.id, 'name', e.target.value)}
                    className="w-full p-2 border rounded"
                  />
                </td>
                <td className="p-3">
                  <select 
                    value={operator.fixedShift || ''} 
                    onChange={(e) => updateOperator(operator.id, 'fixedShift', e.target.value)}
                    className="w-full p-2 border rounded"
                  >
                    <option value="">Rotation</option>
                    <option value="I">I Shift</option>
                    <option value="II">II Shift</option>
                    <option value="III">III Shift</option>
                  </select>
                </td>
                <td className="p-3">
                  <select 
                    value={operator.fixedOff || ''} 
                    onChange={(e) => updateOperator(operator.id, 'fixedOff', e.target.value)}
                    className="w-full p-2 border rounded"
                  >
                    <option value="">No Fixed Off</option>
                    <option value="Saturday">Saturday</option>
                    <option value="Sunday">Sunday</option>
                    <option value="Monday">Monday</option>
                    <option value="Tuesday">Tuesday</option>
                    <option value="Wednesday">Wednesday</option>
                    <option value="Thursday">Thursday</option>
                    <option value="Friday">Friday</option>
                  </select>
                </td>
                <td className="p-3">
                  <button onClick={() => deleteOperator(operator.id)} className="btn-danger btn-sm">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderShiftsTab = () => (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-2xl font-bold mb-6">Shift Master</h2>
      
      <div className="overflow-x-auto mb-8">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="p-3 text-left">Shift Name</th>
              <th className="p-3 text-left">Start Time</th>
              <th className="p-3 text-left">End Time</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b">
              <td className="p-3"><strong>I Shift</strong></td>
              <td className="p-3">06:00</td>
              <td className="p-3">14:00</td>
            </tr>
            <tr className="border-b">
              <td className="p-3"><strong>II Shift</strong></td>
              <td className="p-3">14:00</td>
              <td className="p-3">22:00</td>
            </tr>
            <tr className="border-b">
              <td className="p-3"><strong>III Shift</strong></td>
              <td className="p-3">22:00</td>
              <td className="p-3">06:00</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div>
        <h3 className="text-xl font-semibold mb-4">Rotation Pattern Settings</h3>
        <div className="bg-gray-50 p-4 rounded-lg border">
          <p className="text-gray-700 mb-4">Current Pattern: After I shift → OFF → III shift → OFF → II shift → OFF → I shift</p>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold">Pattern:</span>
            <span className="inline-block px-2 py-1 rounded text-xs font-semibold bg-purple-100 text-purple-800">III</span>
            <span className="inline-block px-2 py-1 rounded text-xs font-semibold bg-gray-100 text-gray-600">OFF</span>
            <span className="inline-block px-2 py-1 rounded text-xs font-semibold bg-green-100 text-green-800">II</span>
            <span className="inline-block px-2 py-1 rounded text-xs font-semibold bg-gray-100 text-gray-600">OFF</span>
            <span className="inline-block px-2 py-1 rounded text-xs font-semibold bg-blue-100 text-blue-800">I</span>
            <span className="inline-block px-2 py-1 rounded text-xs font-semibold bg-gray-100 text-gray-600">OFF</span>
            <span className="inline-block px-2 py-1 rounded text-xs font-semibold bg-gray-100 text-gray-600">OFF</span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderHolidaysTab = () => (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Paid Holiday (PH) Master</h2>
        <button onClick={addHoliday} className="btn-primary">
          <Plus className="w-4 h-4" />
          Add Holiday
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="p-3 text-left">Date</th>
              <th className="p-3 text-left">Holiday Name</th>
              <th className="p-3 text-left">Type</th>
              <th className="p-3 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {holidays.map(holiday => (
              <tr key={holiday.id} className="border-b">
                <td className="p-3">
                  <input 
                    type="date" 
                    value={holiday.date} 
                    onChange={(e) => updateHoliday(holiday.id, 'date', e.target.value)}
                    className="w-full p-2 border rounded"
                  />
                </td>
                <td className="p-3">
                  <input 
                    type="text" 
                    value={holiday.name} 
                    onChange={(e) => updateHoliday(holiday.id, 'name', e.target.value)}
                    className="w-full p-2 border rounded"
                  />
                </td>
                <td className="p-3">
                  <select 
                    value={holiday.type} 
                    onChange={(e) => updateHoliday(holiday.id, 'type', e.target.value)}
                    className="w-full p-2 border rounded"
                  >
                    <option value="National">National</option>
                    <option value="Religious">Religious</option>
                    <option value="Regional">Regional</option>
                    <option value="Company">Company</option>
                  </select>
                </td>
                <td className="p-3">
                  <button onClick={() => deleteHoliday(holiday.id)} className="btn-danger btn-sm">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderSettingsTab = () => (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-2xl font-bold mb-6">Settings</h2>
      
      <div className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Schedule Name</label>
          <input 
            type="text" 
            value={scheduleName} 
            onChange={(e) => setScheduleName(e.target.value)}
            className="w-full p-3 border rounded-lg"
            placeholder="e.g., Impregnation Shift Schedule"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Week Start Day</label>
          <select className="w-full p-3 border rounded-lg">
            <option value="Saturday">Saturday</option>
            <option value="Sunday">Sunday</option>
            <option value="Monday">Monday</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Customization Options</label>
          <div className="bg-gray-50 p-4 rounded-lg border space-y-2">
            <label className="flex items-center gap-2">
              <input type="checkbox" defaultChecked />
              <span>Enable automatic shift rotation</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" defaultChecked />
              <span>Auto-detect paid holidays</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" />
              <span>Track overtime hours</span>
            </label>
          </div>
        </div>

        <button 
          onClick={() => alert('Settings saved successfully!')} 
          className="btn-primary"
        >
          <Save className="w-4 h-4" />
          Save Settings
        </button>
      </div>
    </div>
  );

  const renderHistoryTab = () => (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-2xl font-bold mb-6">Schedule History</h2>
      
      <div className="mb-6">
        <button className="btn-primary mr-2">Weekly</button>
        <button className="btn mr-2">Monthly</button>
        <button className="btn">Yearly</button>
      </div>

      {scheduleHistory.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <Calendar className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <p>No schedule history available. Create and save schedules to see them here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {scheduleHistory.map(history => {
            const endDate = new Date(history.weekStart);
            endDate.setDate(history.weekStart.getDate() + 6);
            
            return (
              <div key={history.id} className="bg-gray-50 p-4 rounded-lg border">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-semibold">Shift Schedule</h3>
                    <p className="text-gray-600 text-sm">
                      {formatDate(history.weekStart)} to {formatDate(endDate)}
                    </p>
                    <p className="text-gray-400 text-xs">
                      Created: {history.createdAt.toLocaleDateString()}
                    </p>
                  </div>
                  <button 
                    onClick={() => loadHistorySchedule(history.id)} 
                    className="btn-primary"
                  >
                    View
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const renderReportsTab = () => {
    const reportData = generateOffReport();

    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-2xl font-bold mb-6">Monthly Off Report</h2>
        
        <div className="flex gap-4 mb-6 flex-wrap">
          <div className="min-w-48">
            <label className="block text-sm font-medium text-gray-700 mb-2">Select Operator</label>
            <select 
              value={reportOperator} 
              onChange={(e) => setReportOperator(e.target.value)}
              className="w-full p-3 border rounded-lg"
            >
              <option value="">Choose Operator</option>
              {operators.map(operator => (
                <option key={operator.id} value={operator.id}>
                  {operator.name} ({operator.empId})
                </option>
              ))}
            </select>
          </div>
          
          <div className="min-w-48">
            <label className="block text-sm font-medium text-gray-700 mb-2">Select Month</label>
            <input 
              type="month" 
              value={reportMonth} 
              onChange={(e) => setReportMonth(e.target.value)}
              className="w-full p-3 border rounded-lg"
            />
          </div>
        </div>

        {reportData && (
          <div className="bg-gray-50 p-4 rounded-lg border">
            <div className="mb-4">
              <h3 className="text-lg font-semibold">Off Days Report</h3>
              <p className="text-sm text-gray-600">{reportData.operator.name} - {reportData.month}</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-semibold mb-2">Summary</h4>
                <div className="bg-white p-4 rounded border">
                  <p>Total Off Days: <strong>{reportData.offDays.length}</strong></p>
                  <p>Working Days: <strong>{reportData.workingDays}</strong></p>
                </div>
              </div>
              
              <div>
                <h4 className="font-semibold mb-2">Off Days List</h4>
                <div className="bg-white p-4 rounded border max-h-40 overflow-y-auto">
                  {reportData.offDays.length === 0 ? (
                    <p className="text-gray-600">No off days found</p>
                  ) : (
                    <ul className="list-disc list-inside">
                      {reportData.offDays.map((day, index) => (
                        <li key={index} className="text-sm">
                          {day.date.getDate()} - {day.day}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Main render
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Auto Shift Scheduler</h1>
          <nav className="flex gap-2 flex-wrap">
            {[
              { id: 'schedule', label: 'Schedule', icon: Calendar },
              { id: 'operators', label: 'Operators', icon: Users },
              { id: 'shifts', label: 'Shifts', icon: Settings },
              { id: 'holidays', label: 'Holidays', icon: Calendar },
              { id: 'settings', label: 'Settings', icon: Settings },
              { id: 'history', label: 'History', icon: History },
              { id: 'reports', label: 'Reports', icon: FileText }
            ].map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setCurrentTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                    currentTab === tab.id
                      ? 'bg-blue-600 text-white'
                      : 'hover:bg-gray-100 text-gray-700'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 py-6">
        {currentTab === 'schedule' && renderScheduleTab()}
        {currentTab === 'operators' && renderOperatorsTab()}
        {currentTab === 'shifts' && renderShiftsTab()}
        {currentTab === 'holidays' && renderHolidaysTab()}
        {currentTab === 'settings' && renderSettingsTab()}
        {currentTab === 'history' && renderHistoryTab()}
        {currentTab === 'reports' && renderReportsTab()}
      </div>

      {/* Custom Styles */}
      <style jsx>{}</style>
    </div>
  );
};

export default AutoShiftScheduler;