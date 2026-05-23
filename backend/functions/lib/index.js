"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onProductWrite = exports.barcodeLookup = void 0;
const https_1 = require("firebase-functions/v2/https");
const firestore_1 = require("firebase-functions/v2/firestore");
const logger = require("firebase-functions/logger");
const app_1 = require("firebase-admin/app");
const firestore_2 = require("firebase-admin/firestore");
// Initialize the Admin SDK layer to grant security rules access to server triggers
(0, app_1.initializeApp)();
const db = (0, firestore_2.getFirestore)();
/**
 * RELATIONAL PRODUCT SCHEMA LOOKUP MATRIX
 * Simulates structural central catalog rows used by retail grocery chains
 */
const MOCK_RETAIL_CATALOG = {
    "123456789": {
        productName: "Premium Refined White Sugar",
        brand: "LankaSugar",
        unit: "kg",
        defaultPrice: 320.00,
        supplier: "Island Wholesale Distributors"
    },
    "987654321": {
        productName: "Fresh Mango Nectar Juices",
        brand: "FruitBlast",
        unit: "ml",
        defaultPrice: 210.00,
        supplier: "Cargills Agro Holdings"
    }
};
/**
 * 1. HTTP ENDPOINT: barcodeLookup
 * Exposes a clean, asynchronous web target for your Flutter app to auto-fill SKU metadata
 */
exports.barcodeLookup = (0, https_1.onRequest)({ cors: true }, (request, response) => {
    const barcode = request.query.barcode;
    logger.info(`[ZELLYNX API] Checking master index records for incoming Barcode SKU: ${barcode}`);
    if (!barcode) {
        response.status(400).json({ error: "Required parameter 'barcode' is missing from request arguments." });
        return;
    }
    const catalogProduct = MOCK_RETAIL_CATALOG[barcode];
    if (catalogProduct) {
        // Dispatch structural product data back to the mobile client
        response.status(200).json(catalogProduct);
    }
    else {
        response.status(404).json({ error: "Item code configuration not present in central enterprise profiles." });
    }
});
/**
 * 2. FIRESTORE DB TRIGGER: onProductWrite
 * Constantly runs in the background whenever a Shop Owner updates an inventory card balance.
 */
exports.onProductWrite = (0, firestore_1.onDocumentWritten)("users/{uid}/inventory/{productId}", async (event) => {
    const snapshot = event.data;
    // Clean public listing if item document is removed entirely from private store array
    if (!snapshot || !snapshot.after.exists) {
        const deadListingId = event.params.productId;
        logger.info(`[ZELLYNX ENGINE] Deletion drop verified. Cleaning marketplace index ID: ${deadListingId}`);
        await db.collection("public_listings").doc(deadListingId).delete();
        return;
    }
    const currentProductState = snapshot.after.data();
    const targetId = event.params.productId;
    const vendorUid = event.params.uid;
    if (!currentProductState) {
        logger.info(`[ZELLYNX ENGINE] Document data is undefined. Skipping processing.`);
        return;
    }
    // Modern Marketing Guardrail: If visibility setting is disabled, completely eject item from search visibility
    if (!currentProductState.isPublic) {
        logger.info(`[ZELLYNX ENGINE] Private isolation toggle active for SKU: ${targetId}. Drops out from marketplace query arrays.`);
        await db.collection("public_listings").doc(targetId).delete();
        return;
    }
    // Calculate chronological shelf-life limits
    const timestampNow = new Date();
    const actualExpiryDate = currentProductState.expiryDate.toDate();
    const deltaMilliseconds = Math.abs(actualExpiryDate.getTime() - timestampNow.getTime());
    const remainingDaysLeft = Math.ceil(deltaMilliseconds / (1000 * 60 * 60 * 24));
    let assignmentOfferLabel = "Standard Retail Valuation";
    let microCalculatedMarkdownPrice = currentProductState.price;
    /**
     * HIGH-VELOCITY B2B REVENUE ALGORITHMS
     * Automatically scales discounts up as item shelf-life declines to capture margin velocity
     */
    if (remainingDaysLeft <= 4) {
        assignmentOfferLabel = "🚨 CRITICAL LIQUIDATION FLASH Clearance";
        microCalculatedMarkdownPrice = currentProductState.price * 0.40; // 60% Markdown tier to reclaim baseline asset COGS
    }
    else if (remainingDaysLeft <= 7) {
        assignmentOfferLabel = "🎁 Volume Buy One Get One Free Tier (BOGO Velocity)";
        microCalculatedMarkdownPrice = currentProductState.price; // Keep listing price stable but command double-output execution
    }
    else if (remainingDaysLeft <= 14) {
        assignmentOfferLabel = "🏷 50% Off Marketplace Liquidation Clearance";
        microCalculatedMarkdownPrice = currentProductState.price * 0.50;
    }
    else if (remainingDaysLeft <= 30) {
        assignmentOfferLabel = "🏷 30% Off Gross Margin Recovery Tier";
        microCalculatedMarkdownPrice = currentProductState.price * 0.70;
    }
    // Denormalize and bundle data models cleanly onto public, read-only structures
    const structuredMarketplaceDocument = {
        shopOwnerUID: vendorUid,
        productName: currentProductState.productName,
        brandName: currentProductState.brand,
        unitOfMeasure: currentProductState.unitOfMeasure,
        originalEvaluationPrice: currentProductState.price,
        currentMarketPrice: microCalculatedMarkdownPrice,
        activeOfferTier: assignmentOfferLabel,
        shelfLifeRemainingDays: remainingDaysLeft,
        stockStatusString: `${currentProductState.stockCount} items in system - rest is pending collection`,
        systemSynchronizationTime: new Date()
    };
    logger.info(`[ZELLYNX ENGINE] Markdown cycle re-evaluation finalized for product ID: ${targetId}. Set tier: ${assignmentOfferLabel}`);
    await db.collection("public_listings").doc(targetId).set(structuredMarketplaceDocument, { merge: true });
});
//# sourceMappingURL=index.js.map