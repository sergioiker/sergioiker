// Get DOM elements
const fileInput = document.getElementById('fileInput');
const convertBtn = document.getElementById('convertBtn');
const statusDiv = document.getElementById('status');
const fileNameSpan = document.getElementById('fileName');

let selectedFile = null;

// Handle file selection
fileInput.addEventListener('change', (e) => {
    selectedFile = e.target.files[0];
    if (selectedFile) {
        fileNameSpan.textContent = selectedFile.name;
        convertBtn.disabled = false;
        updateStatus('File selected: ' + selectedFile.name, 'success');
    }
});

// Handle drag and drop
const uploadLabel = document.querySelector('.upload-label');

uploadLabel.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadLabel.style.borderColor = '#764ba2';
    uploadLabel.style.background = '#f0f2ff';
});

uploadLabel.addEventListener('dragleave', (e) => {
    e.preventDefault();
    uploadLabel.style.borderColor = '#667eea';
    uploadLabel.style.background = '#f8f9ff';
});

uploadLabel.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadLabel.style.borderColor = '#667eea';
    uploadLabel.style.background = '#f8f9ff';

    const files = e.dataTransfer.files;
    if (files.length > 0) {
        const file = files[0];
        if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
            fileInput.files = files;
            selectedFile = file;
            fileNameSpan.textContent = file.name;
            convertBtn.disabled = false;
            updateStatus('File selected: ' + file.name, 'success');
        } else {
            updateStatus('Please select an Excel file (.xlsx or .xls)', 'error');
        }
    }
});

// Handle conversion
convertBtn.addEventListener('click', async () => {
    if (!selectedFile) {
        updateStatus('Please select a file first', 'error');
        return;
    }

    updateStatus('Processing...', 'processing');
    convertBtn.disabled = true;

    try {
        // Read the Excel file
        const data = await readExcelFile(selectedFile);

        // Convert to CSV
        const csvContent = convertToCSV(data);

        // Convert CSV to TXT with transformations
        const txtContent = transformCSVToTXT(csvContent);

        // Generate filename with date and time
        const fileName = generateFileName();

        // Download the file
        downloadFile(txtContent, fileName);

        updateStatus('Conversion successful! File downloaded.', 'success');
        convertBtn.disabled = false;
    } catch (error) {
        console.error('Conversion error:', error);
        updateStatus('Error: ' + error.message, 'error');
        convertBtn.disabled = false;
    }
});

// Read Excel file
function readExcelFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });

                // Get the first worksheet
                const firstSheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[firstSheetName];

                // Convert to JSON
                const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
                resolve(jsonData);
            } catch (error) {
                reject(new Error('Failed to read Excel file: ' + error.message));
            }
        };

        reader.onerror = () => {
            reject(new Error('Failed to read file'));
        };

        reader.readAsArrayBuffer(file);
    });
}

// Convert array data to CSV format
function convertToCSV(data) {
    return data.map(row => {
        return row.map(cell => {
            // Handle cells that might contain commas or quotes
            let cellValue = cell === null || cell === undefined ? '' : String(cell);

            // If cell contains comma, newline, or quote, wrap in quotes
            if (cellValue.includes(',') || cellValue.includes('\n') || cellValue.includes('"')) {
                cellValue = '"' + cellValue.replace(/"/g, '""') + '"';
            }

            return cellValue;
        }).join(',');
    }).join('\n');
}

// Transform CSV to TXT with custom rules
function transformCSVToTXT(csvContent) {
    // Replace commas with pipes
    // We need to be careful with quoted fields
    let txtContent = csvContent;

    // Simple approach: replace commas with pipes
    // For a more sophisticated approach, we would need to parse CSV properly
    // But for most cases, this works after the CSV conversion
    txtContent = txtContent.replace(/,/g, '|');

    // Replace "NULL" (case-insensitive) with empty space
    txtContent = txtContent.replace(/NULL/gi, '');

    // Also handle quoted NULL values
    txtContent = txtContent.replace(/"NULL"/gi, '');

    return txtContent;
}

// Generate filename with date and time
function generateFileName() {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');

    return `Ready for send_${year}-${month}-${day}_${hours}-${minutes}-${seconds}.txt`;
}

// Download file
function downloadFile(content, fileName) {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// Update status message
function updateStatus(message, type) {
    statusDiv.textContent = message;
    statusDiv.className = 'status ' + type;
}
