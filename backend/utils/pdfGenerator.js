const PDFDocument = require('pdfkit');
const fs          = require('fs');
const path        = require('path');
const QRCode      = require('qrcode');

const pdfDir = path.join(__dirname, '../uploads/badges');
if (!fs.existsSync(pdfDir)) fs.mkdirSync(pdfDir, { recursive: true });

const generateBadgePDF = async (visitor, pass) => {
  const filename = `badge-${pass.passNumber}.pdf`;
  const filePath = path.join(pdfDir, filename);

  return new Promise(async (resolve, reject) => {
    try {
      const qrBuffer = await QRCode.toBuffer(pass.passNumber, { width: 160 });

      const doc = new PDFDocument({ size: [300, 420], margin: 20 });
      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      doc.rect(0, 0, 300, 60).fill('#1e40af');
      doc.fillColor('white').fontSize(18).font('Helvetica-Bold')
        .text('VISITOR PASS', 0, 20, { align: 'center' });

      doc.rect(0, 60, 300, 28).fill('#dbeafe');
      doc.fillColor('#1e40af').fontSize(11).font('Helvetica-Bold')
        .text(pass.passNumber, 0, 68, { align: 'center' });

      doc.image(qrBuffer, 70, 100, { width: 160, height: 160 });

      let y = 275;
      const field = (label, value) => {
        doc.fillColor('#6b7280').fontSize(9).font('Helvetica')
          .text(label.toUpperCase(), 20, y);
        doc.fillColor('#111827').fontSize(12).font('Helvetica-Bold')
          .text(value || '—', 20, y + 11, { width: 260 });
        y += 34;
      };

      field('Name', visitor.name);
      field('Company', visitor.company || 'Individual');
      field('Purpose', visitor.purpose);
      
      doc.rect(0, 380, 300, 40).fill('#fef9c3');
      doc.fillColor('#92400e').fontSize(9).font('Helvetica')
        .text('VALID UNTIL', 0, 386, { align: 'center' });
      doc.fillColor('#78350f').fontSize(11).font('Helvetica-Bold')
        .text(new Date(pass.validUntil).toLocaleString(), 0, 398, { align: 'center' });

      doc.end();

      stream.on('finish', () => resolve(filePath));
      stream.on('error', reject);
    } catch (err) {
      reject(err);
    }
  });
};

module.exports = { generateBadgePDF, pdfDir };
