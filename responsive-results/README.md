# Responsive test results

Tested using headless Microsoft Edge with viewport emulation, not physical devices.

Viewports: 320×568, 375×667, 390×844, 667×375 (landscape), 768×1024, 820×1180, 1024×768, 1280×800, 1440×900, 1920×1080.

140 checks passed: overview, products and sales in Turkmen, Russian and English at all ten sizes (90 checks), plus product, checkout, settings, receipt and deletion dialog bounds at all ten sizes (50 checks).

The final run includes a long product name and populated inventory/sales. No page-level horizontal overflow, unexpected elements outside viewport bounds, hidden settings control, or horizontally overflowing dialogs were detected. Table content is allowed to scroll inside its own container. Short dialogs scroll internally when necessary.

Screenshots show the Russian overview at each viewport. Source test: ../responsive-test.cjs. Machine-readable results: report.json.

Fixed missing sales controls that prevented full startup, translated-label styling that hid navigation and overlapped metric text, mobile settings access, narrow header/navigation wrapping, tablet grid density and dialog height constraints.

Nine existing workflow tests and syntax checks also pass. Physical iOS/Android devices and Safari/Firefox were not tested. Printing is not part of this responsive test pass.
