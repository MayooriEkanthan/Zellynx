import 'package:flutter/material.dart';
import 'package:mobile/services/barcode_api_service.dart';

void main() {
  runApp(const ZellynxApp());
}

class ZellynxApp extends StatelessWidget {
  const ZellynxApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Zellynx Mobile',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: Colors.deepPurple),
        useMaterial3: true,
      ),
      home: const BarcodeScannerScreen(),
    );
  }
}

class BarcodeScannerScreen extends StatefulWidget {
  const BarcodeScannerScreen({super.key});

  @override
  State<BarcodeScannerScreen> createState() => _BarcodeScannerScreenState();
}

class _BarcodeScannerScreenState extends State<BarcodeScannerScreen> {
  final TextEditingController _barcodeController = TextEditingController();
  final BarcodeApiService _apiService = BarcodeApiService();
  
  bool _isLoading = false;
  Map<String, dynamic>? _productData;
  String? _errorMessage;

  Future<void> _lookupBarcode() async {
    final barcode = _barcodeController.text.trim();
    if (barcode.isEmpty) return;

    setState(() {
      _isLoading = true;
      _productData = null;
      _errorMessage = null;
    });

    final result = await _apiService.lookupBarcode(barcode);

    setState(() {
      _isLoading = false;
      if (result != null) {
        _productData = result;
      } else {
        _errorMessage = 'Product not found or network error occurred.';
      }
    });
  }

  @override
  void dispose() {
    _barcodeController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Zellynx Scanner Test'),
        backgroundColor: Theme.of(context).colorScheme.inversePrimary,
      ),
      body: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text(
              'Enter Barcode (Try: 123456789 or 987654321)',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            TextField(
              controller: _barcodeController,
              decoration: const InputDecoration(
                border: OutlineInputBorder(),
                hintText: 'Scan or type barcode',
              ),
              keyboardType: TextInputType.number,
            ),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: _isLoading ? null : _lookupBarcode,
              child: _isLoading
                  ? const CircularProgressIndicator()
                  : const Text('Lookup Product'),
            ),
            const SizedBox(height: 32),
            if (_errorMessage != null)
              Text(
                _errorMessage!,
                style: const TextStyle(color: Colors.red, fontSize: 16),
              ),
            if (_productData != null)
              Expanded(
                child: Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16.0),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Product: ${_productData!['productName']}',
                            style: Theme.of(context).textTheme.titleLarge),
                        const SizedBox(height: 8),
                        Text('Brand: ${_productData!['brand']}'),
                        Text('Unit: ${_productData!['unit']}'),
                        Text('Price: \$${_productData!['defaultPrice']}'),
                        Text('Supplier: ${_productData!['supplier']}'),
                      ],
                    ),
                  ),
                ),
              )
          ],
        ),
      ),
    );
  }
}
