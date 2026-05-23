import 'package:dio/dio.dart';

class BarcodeApiService {
  // Use 10.0.2.2 instead of localhost for Android emulators
  final String _baseUrl = 'http://localhost:5001/zellynx-dev/us-central1/barcodeLookup';
  final Dio _dio;

  BarcodeApiService() : _dio = Dio(BaseOptions(
    connectTimeout: const Duration(seconds: 5),
    receiveTimeout: const Duration(seconds: 5),
  ));

  /// Looks up a product by its barcode against the Firebase local emulator API.
  Future<Map<String, dynamic>?> lookupBarcode(String barcode) async {
    try {
      final response = await _dio.get(
        _baseUrl,
        queryParameters: {'barcode': barcode},
      );

      if (response.statusCode == 200) {
        return response.data as Map<String, dynamic>;
      }
      return null;
    } on DioException catch (e) {
      if (e.response?.statusCode == 404) {
        print('[BarcodeApiService] Product not found in catalog.');
      } else {
        print('[BarcodeApiService] Network error: ${e.message}');
      }
      return null;
    } catch (e) {
      print('[BarcodeApiService] Unexpected error: $e');
      return null;
    }
  }
}
