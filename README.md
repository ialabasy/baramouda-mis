# Baramouda MIS – Waste Lifecycle Tracking & Performance System

MOIS2101 (Introduction to Information Systems) · Team 6: Ismail, Youssef, Linah, Habiba & Dana

A working prototype of the management information system for **Baramouda**, an Egyptian circular-economy company that turns organic waste into bio-fertilizers. It follows waste from the vendor's request through pickup, receiving, processing and the final Baramouda product, and turns those records into KPIs and reports.

**Live system:** https://ialabasy.github.io/baramouda-mis/

## Four interfaces

| User | What they do | Design |
|---|---|---|
| **Manager** | KPI dashboard against targets, approve / reject vendor requests and assign drivers, collections, batches, products, 9 reports (print / CSV), vendor master data | Full desktop dashboard |
| **Vendor** | Request a pickup by tapping pictures of the waste, follow each request step by step | Mobile app layout, big buttons, pictures, Arabic / English |
| **Collection employee (driver)** | See assigned pickups, call the vendor, enter kg loaded, or record why the waste could not be collected | Big buttons, +/- kg steppers, Arabic / English |
| **Processing worker** | Check delivered waste (all good / part bad / reject), start batches, record the Baramouda products made, report problems | Big buttons, icons, Arabic / English |

## Branding

Uses the Baramouda logo and brand greens (#22B24C, #2A532B). This is a student course prototype, not an official Baramouda system.

## Data

The system starts with the same sample data as the MS Access database (`Baramouda_MIS.accdb`): 20 vendors, 20 employees, 20 waste types, 40 collections, 47 collection-waste lines, 20 processing batches and 24 recycled products. Product names are real Baramouda products; vendor and staff names are sample data.

Tables and relationships match the ERD: Vendor 1–M Collection, Employee 1–M Collection, Collection 1–M CollectionWaste, WasteType 1–M CollectionWaste, ProcessingBatch 1–M CollectionWaste, ProcessingBatch 1–M RecycledProduct.

This is a static prototype hosted on GitHub Pages: every action works and is saved in the browser (localStorage), so each visitor has their own copy. **Reset demo data** restores the original sample data. A production version would replace browser storage with the shared database.

## KPIs (same definitions as the Access queries)

- Intake rejection rate = 1 − accepted kg ÷ collected kg (target ≤ 5%)
- Collection completion = delivered collections ÷ all requests (target ≥ 85%)
- Average processing time = end date − start date for completed batches (target ≤ 15 days)
- Recycling yield = product kg ÷ processed kg for completed batches (target ≥ 45%)

## Run locally

Open `index.html` in a browser, or serve the folder with any static web server.
