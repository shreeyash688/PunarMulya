♻️ PunarMulya – Giving E-Waste a Second Value
An AI-Powered E-Waste Identification and Material Value Estimation Platform

1. Project Overview
PunarMulya is an AI-powered e-waste management platform designed to help electronics shop owners, repair centres, second-hand electronics dealers and individuals identify electronic waste and understand its potential recoverable material value.
The platform uses YOLOv8 object detection to identify supported electronic devices and their visible components from uploaded images.
After detection, the system uses reference data and an estimation algorithm to calculate the approximate recoverable value of materials such as gold, copper and lithium.
Users can also maintain records of multiple electronic devices, view their previous scans and find nearby e-waste recycling facilities.
The main objective of PunarMulya is to make e-waste identification, value estimation and responsible recycling easier through a single web application.

2. Problem Statement
Electronic waste is increasing rapidly, but many people and small electronics businesses do not know how to manage old or damaged electronic devices properly.
Some common problems include:
People do not know the potential value of their old electronic devices.
Electronics shop owners find it difficult to identify recoverable components.
The amount of recoverable material is difficult to estimate.
People often do not know where to find authorised e-waste recyclers.
Managing records of multiple electronic waste items can be difficult.
Valuable materials may be lost when electronic waste is not handled properly.
PunarMulya aims to solve these problems by combining AI-based detection, approximate material value estimation, device inventory management and recycler discovery.

3. Project Objectives
The main objectives of PunarMulya are:
1.Identify electronic devices and their visible components using Artificial Intelligence.
2.Analyse uploaded images using OpenCV and YOLOv8.
3.Display detected objects with bounding boxes and confidence scores.
4.Estimate the potential recoverable value of selected materials.
5.Help users understand the difference between resale value and recoverable material value.
6.Allow electronics shop owners to manage multiple electronic waste items.
7.Help users find nearby e-waste recycling facilities.
8.Maintain scan history and electronic device records.
9.Encourage responsible electronic waste management.

4. Target Users
PunarMulya is primarily designed for:
Target User	How They Can Use PunarMulya
Electronics Shop Owners	Identify old devices and maintain an inventory of electronic waste.
Electronic Repair Centres	Manage damaged devices and estimate their potential material value.
Second-Hand Electronics Dealers	Assess devices before deciding whether to reuse, repair or recycle them.
Small E-Waste Collection Centres	Maintain records and estimate the potential value of collected devices.
Individuals	Understand the potential value of their old electronic devices and find recycling facilities.

5. Main Features
5.1 User Registration and Authentication
Users can create an account and access their personal dashboard.
Features:
User registration.
Secure login and logout.
User profile management.
Personal dashboard.
User-specific device records and scan history.
5.2 AI-Based E-Waste Detection
This is the main AI/ML feature of PunarMulya.
Users can upload an image of an electronic device or capture a photograph using their mobile camera.
The system processes the image and uses YOLOv8 to identify supported electronic devices and visible components.
Initially planned detection classes:
Class	Description
Laptop	Identifies laptops.
Smartphone	Identifies smartphones.
Battery	Identifies visible batteries.
PCB	Identifies printed circuit boards.
Copper Coil	Identifies visible copper coils.
Electronic Chip	Identifies supported electronic chips.
Charger	Identifies chargers.
AI Detection Capabilities:
Image upload.
Mobile camera support.
Image preprocessing using OpenCV.
YOLOv8 object detection.
Bounding boxes around detected objects.
Detection confidence scores.
Multiple object detection in a single image.
Error handling for unclear or unsupported images.
The actual detection capabilities will depend on the classes included in the trained model and the quality of its dataset.
5.3 Manual Device Information
AI detection cannot identify every detail of an electronic device.
Therefore, users can provide additional information after uploading an image.
Example:
Field	Example
Device Type	Laptop
Brand	Dell
Model	Inspiron 15
Condition	Damaged
Working Status	Not Working
Battery Available	Yes
Charger Available	No
This information helps the system generate more meaningful estimates.
5.4 Material Value Estimation
After detecting the device or its visible components, PunarMulya estimates the potential recoverable value of selected materials.
Materials considered:
Gold
Copper
Lithium
The estimation algorithm uses:
Reference material recovery ratios.
Estimated component weights.
Recovery efficiency assumptions.
Reference metal prices.
Material-specific estimation formulas.
Example of an illustrative estimate:
Material	Estimated Value
Gold	₹150
Copper	₹100
Lithium	₹80
Other Materials	₹70
Total	₹400
These figures are only examples and do not represent actual market prices or verified material quantities.
Important: YOLOv8 identifies objects. It cannot directly calculate the exact quantity of gold, copper or lithium inside an electronic device.
The estimation algorithm uses reference data and assumptions to calculate an approximate value. Results should preferably be displayed as a range rather than a guaranteed selling price.
5.5 Device Inventory Management
This feature is especially useful for electronics shop owners and repair centres.
Users can save and manage multiple electronic waste items under one account.
Features:
Add multiple electronic devices.
Save individual device information.
Save AI detection results.
View estimated material values.
View previously scanned devices.
Update device information.
Track user-reported recycling status.
View combined estimated inventory value.
Example Inventory:
Device	Estimated Value	Status
Dell Laptop	₹450	Pending
HP Laptop	₹350	Handed Over
Samsung Phone	₹180	Pending
Old Charger	₹40	Unknown
Values and statuses are illustrative.
5.6 Find Nearby Recyclers
PunarMulya helps users discover e-waste recycling facilities.
Features:
Find nearby recycling facilities.
Display recycler locations on a map.
Show recycler addresses.
Display contact information.
Show available recycling services.
View distance from the user's location.
Recycler information should be verified before a facility is labelled as authorised. Unverified listings must not be presented as confirmed authorised recyclers.
5.7 Scan History
Users can view their previous image scans and results.
Features:
View previously scanned devices.
View detection results.
View device details.
View estimated material values.
Open saved device records.
5.8 Personal Dashboard
The dashboard provides an overview of the user's activities.
It can display:
Total devices scanned.
Total devices in inventory.
Estimated total material value.
Recent scans.
Inventory summary.
Quick access to scan a new device.
Quick access to nearby recyclers.
Dashboard statistics should be calculated from actual saved records.
5.9 Recycling Status Tracking
Users can optionally update the status of their electronic devices.
Suggested statuses:
Status	Meaning
Scanned	The device has been analysed by the platform.
Ready for Recycling	The user has marked the device as ready.
Handed Over	The user reports handing the device to a recycler.
Recycling Confirmed	Recycling has been confirmed through reliable proof or recycler confirmation.
Unknown / Not Updated	No recycling status has been provided.
Important: The website cannot automatically know whether a device has actually been recycled.
If the user does not update the status, the device remains in the inventory with an Unknown / Not Updated status. The system must not automatically mark it as recycled.

6. Dashboard Layout
The main dashboard will provide easy access to the platform's important features.
Main Navigation
Dashboard
Scan E-Waste
My Inventory
Find Recyclers
Scan History
Profile
Dashboard Overview Cards
Dashboard Card	Information
Total Scanned	Number of devices scanned.
Total Inventory	Number of devices saved.
Estimated Material Value	Combined approximate material value of saved devices.
Main Dashboard Sections
1.Quick Scan: Button to upload or capture a new device image.
2.Recent Scans: Displays recently analysed electronic devices.
3.Inventory Summary: Shows a preview of saved devices.
4.Recycler Section: Provides access to nearby recycling facilities.
The dashboard will be responsive and designed to work on desktop, tablet and mobile devices.

7. Complete Project Workflow
The following steps explain how PunarMulya works from beginning to end.
Step 1 – User Registration
The user creates an account or logs in to the platform.
Step 2 – Dashboard
After successful login, the user enters their personal dashboard.
Step 3 – Add E-Waste Device
The user selects the Scan E-Waste option.
Step 4 – Upload Image
The user uploads an image or captures a photograph using their device camera.
Step 5 – Image Processing
OpenCV processes the uploaded image and prepares it for AI analysis.
Step 6 – AI Detection
The YOLOv8 model analyses the image and identifies supported electronic devices or visible components.
Step 7 – Display Detection Results
The platform displays:
Detected objects.
Bounding boxes.
Confidence scores.
Number of detected objects.
Step 8 – Enter Device Information
The user provides additional information such as:
Device type.
Brand.
Model.
Condition.
Working status.
Battery availability.
Step 9 – Material Value Estimation
The backend uses reference data and estimation formulas to calculate the approximate recoverable material value.
Step 10 – Display Results
The user views the detection results and estimated material value.
Step 11 – Save Device
The user saves the device information and scan results to their personal inventory.
Step 12 – Manage Inventory
The user can view and manage multiple saved electronic devices.
Step 13 – Find Recyclers
The user can search for nearby e-waste recycling facilities through the map.
Step 14 – Update Recycling Status
The user can optionally update the device's recycling status.
Workflow Summary:
Register/Login → Dashboard → Scan E-Waste → Upload Image → OpenCV Processing → YOLOv8 Detection → Device Information → Material Value Estimation → Save to Inventory → Find Recycler

8. Technology Stack
The project uses the following technologies.
Component	Technology	Purpose
Frontend	React.js	Build the website interface.
UI Design	Tailwind CSS	Create responsive layouts and styling.
Backend	Python	Handle application logic.
Backend Framework	FastAPI	Develop backend APIs.
Object Detection	YOLOv8	Identify electronic devices and components.
Image Processing	OpenCV	Process uploaded images.
AI Framework	PyTorch	Support the AI model.
Database	Supabase PostgreSQL	Store user and device information.
Image Storage	Supabase Storage (optional)	Store uploaded images if required.
Maps	Leaflet	Display recycler locations.
Map Data	OpenStreetMap	Provide map data.
Version Control	Git and GitHub	Manage project source code.

9. System Architecture
PunarMulya consists of three major components.
9.1 Frontend
Technology: React.js and Tailwind CSS
The frontend handles:
Registration and login.
Personal dashboard.
Image upload and camera access.
Device information forms.
AI detection results.
Material value display.
Device inventory.
Scan history.
Recycler map.
9.2 Backend
Technology: Python and FastAPI
The backend handles:
Authentication-related operations.
API requests from the frontend.
Image analysis requests.
Communication with the YOLOv8 model.
Material value estimation.
Device inventory management.
Scan history.
Recycler information.
Database operations.
9.3 AI/ML Module
Technology: YOLOv8, OpenCV and PyTorch
The AI/ML module handles:
Dataset preparation.
Image annotation.
Image preprocessing.
YOLOv8 model training or fine-tuning.
Electronic device and component detection.
Confidence score generation.
Detection result generation.
Architecture Flow
                USER
                  |
                  v
          REACT.JS FRONTEND
                  |
                  v
            FASTAPI BACKEND
                  |
        +---------+----------+
        |                    |
        v                    v
    AI/ML MODULE         SUPABASE
        |                    |
        v                    v
     YOLOv8             PostgreSQL
        |
        v
  DETECTION RESULTS
        |
        v
 MATERIAL ESTIMATION
        |
        v
  RESULTS TO FRONTEND
        |
        v
   USER DASHBOARD

10. Database Structure
The database will maintain the information required by the platform.
Table	Purpose
Users	Store user account information.
Devices	Store electronic device details.
Scans	Store image analysis and detection results.
Material Estimates	Store estimated material quantities and values.
Inventory	Maintain devices belonging to each user.
Recyclers	Store recycler information and verification status.
Recycling History	Maintain recycling status updates and records.
The final database structure will be decided during backend development.

11. AI/ML Model Development
The main AI component of PunarMulya is YOLOv8.
Model Purpose
The model identifies supported electronic devices and visible components from images.
Development Process
1.Collect suitable electronic device images.
2.Prepare the dataset.
3.Annotate images with bounding boxes.
4.Divide the dataset into training, validation and testing sets.
5.Train or fine-tune the YOLOv8 model.
6.Evaluate the trained model.
7.Integrate the model with the FastAPI backend.
8.Test detection using new images.
Model Evaluation
The model can be evaluated using:
Precision.
Recall.
Mean Average Precision (mAP).
Detection confidence.
Inference time.
The final model performance will depend on the quality, quantity and variety of the training dataset.

12. Material Value Estimation Logic
The platform uses an estimation algorithm to calculate the approximate value of recoverable materials.
Estimation Process
1.Identify the device or supported component.
2.Use reference data to estimate its material composition.
3.Estimate the potential recoverable material quantity.
4.Apply recovery efficiency assumptions.
5.Use reference material prices.
6.Calculate the estimated material value.
7.Display the result to the user.
Basic Calculation
Recoverable Quantity =
Estimated Material Quantity × Recovery Efficiency

Estimated Material Value =
Recoverable Quantity × Reference Material Price
The actual implementation may use different reference values and formulas for different device types and components.
Important Limitations:
A photograph cannot reveal every internal component.
YOLOv8 does not measure the exact weight of materials.
Material quantities depend on reference assumptions.
Actual recovery depends on the recycling process.
Market prices can change.
Actual recycler offers may differ from platform estimates.
Therefore, the platform displays approximate informational estimates, not guaranteed selling prices.

13. Difference Between Resale Value and Material Value
PunarMulya distinguishes between two different types of value.
1. Second-Hand Resale Value
The estimated value of an electronic device if it can be repaired, reused or sold.
2. Recoverable Material Value
The estimated value of materials such as gold, copper and lithium that may be recovered through recycling.
These values are not the same.
For example, a working laptop may have a higher resale value than its recoverable material value. A completely damaged laptop may be more suitable for material recovery.
Advanced resale value estimation is considered a future enhancement rather than a mandatory core feature.

14. Project Folder Structure
The following is a proposed folder structure. The final structure may change during development.
PunarMulya/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── assets/
│   │   ├── context/
│   │   └── App.jsx
│   │
│   └── package.json
│
├── backend/
│   ├── app/
│   │   ├── routes/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── database/
│   │   └── main.py
│   │
│   ├── requirements.txt
│   └── .env.example
│
├── ai_model/
│   ├── dataset/
│   ├── weights/
│   ├── training/
│   ├── testing/
│   └── detection.py
│
├── documentation/
│
├── .gitignore
└── README.md

15. Installation and Setup
The following instructions describe the general local development setup. Exact commands and environment variables may be adjusted according to the final project configuration.
Prerequisites
Install the following:
Python 3.10 or compatible version.
Node.js and npm.
Git.
Visual Studio Code or another code editor.
A Supabase project.
Required Python and JavaScript dependencies.
Step 1 – Clone the Repository
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd PunarMulya
Step 2 – Frontend Setup
cd frontend
npm install
Start the frontend development server:
npm run dev
Step 3 – Backend Setup
Open another terminal:
cd backend
Create a virtual environment:
python -m venv venv
Activate it on Windows:
venv\Scripts\activate
Install the required dependencies:
pip install -r requirements.txt
Start the FastAPI development server:
uvicorn app.main:app --reload
Step 4 – AI Model Setup
Install the required AI/ML dependencies according to the model configuration.
Ensure that:
The trained YOLOv8 model weights are available.
The model configuration is correct.
The backend can access the model.
The required image-processing dependencies are installed.
Step 5 – Database Setup
Configure the Supabase project and provide the required database credentials through environment variables.
Security Note: Never upload actual passwords, API secrets, private keys or other sensitive credentials to GitHub. Use environment variables and keep .env files out of version control.

16. Team Responsibilities
The project is divided into three main development responsibilities.
Member	Role	Responsibilities
Member 1	AI/ML Developer	Dataset preparation, image annotation, YOLOv8 training, object detection and model evaluation.
Member 2	Backend Developer	FastAPI, database integration, material estimation, device APIs, inventory and recycler information.
Member 3	Frontend Developer	React.js, Tailwind CSS, authentication pages, dashboard, image upload, results and inventory interface.
All three members will participate in:
Frontend and backend integration.
AI model integration.
Testing and debugging.
Project documentation.
Final project demonstration.

17. Testing and Evaluation
The project will be tested to ensure that the major features work correctly.
Frontend Testing
Registration and login.
Dashboard navigation.
Image upload.
Camera functionality.
Device information forms.
Inventory display.
Responsive layout.
Backend Testing
API functionality.
Database operations.
Device record creation and retrieval.
Scan history.
Material estimation.
User-specific data access.
AI/ML Testing
Detection of supported objects.
Bounding box accuracy.
Confidence scores.
Multiple object detection.
Performance on unseen images.
Integration Testing
Frontend and backend communication.
Backend and AI model communication.
Database integration.
Complete scan-to-inventory workflow.

18. Project Limitations
PunarMulya is an academic mini-project. Its estimates are intended for informational and educational purposes.
The following limitations should be considered:
1.A photograph of a closed electronic device cannot reveal its hidden internal components.
2.YOLOv8 cannot determine the exact quantity of recoverable metals from an image.
3.Material estimation depends on reference data and assumptions.
4.Actual recycling prices depend on material quality, recovery processes and recycler policies.
5.AI detection may produce incorrect results.
6.Recycler information must be verified before being presented as authorised.
7.The platform cannot automatically confirm whether a device has actually been recycled.
8.Second-hand resale value and recoverable material value are different.
The platform will clearly communicate these limitations to users.

19. Future Enhancements
The following features may be considered in future versions:
Advanced second-hand resale value estimation.
Recycler buyback offers.
Recycler comparison.
Bulk image scanning.
Advanced environmental impact tracking.
Admin analytics dashboard.
Expanded YOLOv8 detection classes.
Improved material estimation using more detailed component reference data.
Recycler confirmation and digital recycling receipts.
Advanced reporting for electronics businesses.
These features are not mandatory for the initial version.

20. Expected Outcome
At the end of development, we aim to create a functional, responsive AI-powered e-waste management website that can:
Identify supported electronic devices and visible components.
Display AI detection results.
Estimate potential recoverable material value.
Allow users to save and manage multiple electronic devices.
Display previous scan records.
Help users discover nearby e-waste recycling facilities.
Provide a personal dashboard with useful statistics.
The project demonstrates the practical application of Artificial Intelligence, Machine Learning, image processing, web development and database management in addressing an environmental problem.

21. Sustainable Development Goals (SDGs)
PunarMulya supports the following United Nations Sustainable Development Goals.
SDG	Name	Project Contribution
SDG 12	Responsible Consumption and Production	Encourages responsible e-waste management, reuse and recycling.
SDG 11	Sustainable Cities and Communities	Supports better electronic waste management through recycler discovery.
SDG 3	Good Health and Well-being	Promotes safer e-waste handling and awareness of the risks of improper disposal.

22. Project Information
Category	Details
Project Name	PunarMulya
Tagline	Giving E-Waste a Second Value
Project Type	B.Tech Mini Project
Domain	Artificial Intelligence and Machine Learning
Application Type	Responsive Web Application
Primary Users	Electronics Shop Owners and Repair Centres
Frontend	React.js and Tailwind CSS
Backend	Python and FastAPI
AI Model	YOLOv8
Image Processing	OpenCV
Database	Supabase PostgreSQL
Maps	Leaflet and OpenStreetMap
Team Size	3 Members

23. Conclusion
PunarMulya aims to make electronic waste identification and management easier by combining AI-based object detection, material value estimation, device inventory management and recycler discovery.
Instead of treating old electronic devices simply as waste, the platform helps users understand their potential recoverable material value and make more informed decisions about reuse and recycling.
PunarMulya – Giving E-Waste a Second Value.
Identify. Estimate. Manage. Recycle.
