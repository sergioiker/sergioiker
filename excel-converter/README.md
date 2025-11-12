# Excel to TXT Converter

A simple web application that converts Excel files to TXT format with custom transformations.

## Features

- Upload Excel files (.xlsx, .xls) via click or drag-and-drop
- Converts Excel → CSV → TXT format
- Applies custom transformations:
  - Replaces commas (,) with pipes (|)
  - Removes "NULL" values (replaces with empty space)
- Downloads file with timestamp: "Ready for send_YYYY-MM-DD_HH-MM-SS.txt"
- Clean, modern, responsive UI
- No server required - runs entirely in the browser

## How to Use

1. Open `index.html` in your web browser
2. Click the upload area or drag and drop an Excel file
3. Click "Convert to TXT" button
4. The converted file will automatically download

## Technical Details

- **Frontend**: HTML, CSS, JavaScript
- **Libraries**: SheetJS (xlsx) for Excel file processing
- **No backend required**: All processing happens client-side

## File Structure

```
excel-converter/
├── index.html      # Main HTML interface
├── style.css       # Styling and layout
├── converter.js    # Conversion logic
└── README.md       # This file
```

## Conversion Process

1. **Excel to CSV**: Reads Excel file using SheetJS library and converts to CSV format
2. **CSV to TXT**: Applies the following transformations:
   - Replaces all commas with pipe characters (|)
   - Removes all instances of "NULL" (case-insensitive)
3. **File Naming**: Generates filename with format: `Ready for send_YYYY-MM-DD_HH-MM-SS.txt`

## Browser Compatibility

Works in all modern browsers that support:
- File API
- Blob API
- ES6 JavaScript features

## License

MIT
