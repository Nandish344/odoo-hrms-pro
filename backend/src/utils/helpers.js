// Helpers & Utility functions for Odoo HRMS Pro

const sendSuccess = (res, message = 'Success', data = {}, statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data
  });
};

const sendError = (res, message = 'An error occurred', statusCode = 500, errors = null) => {
  return res.status(statusCode).json({
    success: false,
    message,
    errors
  });
};

// Calculate working days between two dates, excluding weekends and holidays
const calculateWorkingDays = (startDateStr, endDateStr, holidayDates = []) => {
  const start = new Date(startDateStr);
  const end = new Date(endDateStr);
  
  if (start > end) return 0;
  
  let count = 0;
  const cur = new Date(start);
  
  const holidaySet = new Set(holidayDates.map(h => new Date(h).toISOString().split('T')[0]));

  while (cur <= end) {
    const dayOfWeek = cur.getDay();
    const dateFormatted = cur.toISOString().split('T')[0];
    
    // 0 = Sunday, 6 = Saturday
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const isHoliday = holidaySet.has(dateFormatted);
    
    if (!isWeekend && !isHoliday) {
      count++;
    }
    cur.setDate(cur.getDate() + 1);
  }
  
  return count;
};

// Validate password complexity
const validatePasswordSecurity = (password) => {
  if (!password || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must contain at least one uppercase letter (A-Z).';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must contain at least one lowercase letter (a-z).';
  }
  if (!/[0-9]/.test(password)) {
    return 'Password must contain at least one numeric digit (0-9).';
  }
  if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
    return 'Password must contain at least one special character (!@#$%^&* etc).';
  }
  return null;
};

module.exports = {
  sendSuccess,
  sendError,
  calculateWorkingDays,
  validatePasswordSecurity
};
