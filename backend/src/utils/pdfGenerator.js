const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const payslipDir = path.join(__dirname, '../../uploads/payslips');
if (!fs.existsSync(payslipDir)) {
  fs.mkdirSync(payslipDir, { recursive: true });
}

// Generate PDF Payslip
async function generatePayslipPDF(payrollData, employeeData) {
  return new Promise((resolve, reject) => {
    try {
      const fileName = `payslip_${employeeData.employee_id}_${payrollData.month}_${payrollData.year}.pdf`;
      const filePath = path.join(payslipDir, fileName);
      const relativeUrl = `/uploads/payslips/${fileName}`;

      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      // Header Brand
      doc.rect(40, 40, 515, 60).fill('#582C83'); // Odoo Purple Accent
      doc.fillColor('#FFFFFF').fontSize(22).font('Helvetica-Bold').text('ODOO HRMS PRO', 60, 52);
      doc.fontSize(10).font('Helvetica').text('CONFIDENTIAL SALARY PAYSLIP', 60, 78);
      doc.fontSize(9).text(`Month: ${getMonthName(payrollData.month)} ${payrollData.year}`, 400, 78, { align: 'right' });

      // Employee Information Box
      doc.moveDown(3);
      const startY = 120;
      doc.rect(40, startY, 515, 80).stroke('#E2E8F0');
      
      doc.fillColor('#1E293B').fontSize(11).font('Helvetica-Bold').text('Employee Information', 55, startY + 10);
      doc.fontSize(9).font('Helvetica').fillColor('#475569');
      
      doc.text(`Employee ID: ${employeeData.employee_id}`, 55, startY + 30);
      doc.text(`Name: ${employeeData.first_name} ${employeeData.last_name}`, 55, startY + 45);
      doc.text(`Email: ${employeeData.email}`, 55, startY + 60);

      doc.text(`Department: ${employeeData.department_name || 'Engineering'}`, 300, startY + 30);
      doc.text(`Designation: ${employeeData.designation_title || 'Software Engineer'}`, 300, startY + 45);
      doc.text(`Payment Status: ${payrollData.payment_status || 'PAID'}`, 300, startY + 60);

      // Salary Breakdown Table
      const tableTop = 220;
      doc.rect(40, tableTop, 250, 25).fill('#F1F5F9');
      doc.rect(305, tableTop, 250, 25).fill('#F1F5F9');

      doc.fillColor('#1E293B').fontSize(10).font('Helvetica-Bold');
      doc.text('Earnings (Components)', 55, tableTop + 7);
      doc.text('Amount (INR)', 210, tableTop + 7);

      doc.text('Deductions (Components)', 320, tableTop + 7);
      doc.text('Amount (INR)', 475, tableTop + 7);

      // Rows
      let curY = tableTop + 35;
      const earnings = [
        { label: 'Basic Salary', amount: Number(payrollData.basic_salary || 0) },
        { label: 'House Rent Allowance (HRA)', amount: Number(payrollData.hra || 0) },
        { label: 'Special & Other Allowances', amount: Number(payrollData.allowances || 0) }
      ];

      const deductions = [
        { label: 'Provident Fund (PF)', amount: Number(payrollData.pf_deduction || 0) },
        { label: 'Income Tax (TDS)', amount: Number(payrollData.tax_deduction || 0) },
        { label: 'Other Deductions', amount: Number(payrollData.other_deductions || 0) }
      ];

      const totalEarnings = earnings.reduce((acc, x) => acc + x.amount, 0);
      const totalDeductions = deductions.reduce((acc, x) => acc + x.amount, 0);
      const netPay = Number(payrollData.net_salary || (totalEarnings - totalDeductions));

      doc.font('Helvetica').fontSize(9).fillColor('#334155');
      for (let i = 0; i < Math.max(earnings.length, deductions.length); i++) {
        if (earnings[i]) {
          doc.text(earnings[i].label, 55, curY);
          doc.text(`₹${earnings[i].amount.toLocaleString('en-IN')}`, 210, curY);
        }
        if (deductions[i]) {
          doc.text(deductions[i].label, 320, curY);
          doc.text(`₹${deductions[i].amount.toLocaleString('en-IN')}`, 475, curY);
        }
        curY += 20;
      }

      // Total Line
      doc.moveTo(40, curY + 5).lineTo(290, curY + 5).stroke('#CBD5E1');
      doc.moveTo(305, curY + 5).lineTo(555, curY + 5).stroke('#CBD5E1');
      curY += 15;

      doc.font('Helvetica-Bold').fontSize(10).fillColor('#0F172A');
      doc.text('Total Gross Earnings', 55, curY);
      doc.text(`₹${totalEarnings.toLocaleString('en-IN')}`, 210, curY);

      doc.text('Total Deductions', 320, curY);
      doc.text(`₹${totalDeductions.toLocaleString('en-IN')}`, 475, curY);

      // Net Pay Highlight Box
      curY += 35;
      doc.rect(40, curY, 515, 50).fill('#ECFDF5').stroke('#10B981');
      doc.fillColor('#065F46').font('Helvetica-Bold').fontSize(12);
      doc.text('NET SALARY PAYABLE', 60, curY + 18);
      doc.fontSize(16).text(`₹${netPay.toLocaleString('en-IN')}`, 400, curY + 16, { align: 'right' });

      // Footer
      doc.fontSize(8).fillColor('#94A3B8').font('Helvetica').text(
        'This is a system-generated computer document from Odoo HRMS Pro. No physical signature is required.',
        40,
        740,
        { align: 'center', width: 515 }
      );

      doc.end();

      stream.on('finish', () => {
        resolve({ fileName, filePath, relativeUrl });
      });

      stream.on('error', (err) => {
        reject(err);
      });
    } catch (err) {
      reject(err);
    }
  });
}

function getMonthName(monthNum) {
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return months[monthNum - 1] || `Month ${monthNum}`;
}

module.exports = {
  generatePayslipPDF
};
