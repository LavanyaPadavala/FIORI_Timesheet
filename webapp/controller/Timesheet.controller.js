sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/util/File"
], (Controller, JSONModel, File) => {
    "use strict";

    return Controller.extend("antericinfo.timesheet.timesheet.controller.Timesheet", {

        onInit() {
            const oModel = new JSONModel();
            oModel.loadData("../model/TimeSheet.json",null,false);
            const oData = oModel.getData();

            
            for (let weekKey in oData) {
                const aWeekData = oData[weekKey];

                aWeekData.forEach(emp => {
                    emp.Total = emp.hours.reduce((a, b) => a + b, 0);
                });

        
                const dayTotals = [0, 0, 0, 0, 0];
                let totalManhoursSum = 0;

                aWeekData.forEach(emp => {
                    emp.hours.forEach((h, i) => dayTotals[i] += h);
                    totalManhoursSum += emp.Total;
                });
   
                aWeekData.push({
                    "ID": "",
                    "Employee Name": "TOTAL",
                    "Position Title": "",
                    "PAF Num": "",
                    "hours": dayTotals,
                    "Total": totalManhoursSum
                }); 
            }

            oModel.setData(oData);
            this.getView().setModel(oModel, "employeeModel");
        },

        onDownload(oEvent) {
    const oView = this.getView();
    const oModel = oView.getModel("employeeModel");
    const oData = oModel.getData();

    
    const oIconTabBar = oView.byId("idIconTabBar");
    const sWeekKey = oIconTabBar.getSelectedKey(); // "Week1", "Week2", etc.

    const aWeekData = oData[sWeekKey];

   
    let csv = "ID,Employee Name,Position Title,PAF Num,Day1,Day2,Day3,Day4,Day5,Total Manhours\n";

    aWeekData.forEach(emp => {
        csv += [
            emp["ID"] || "",
            emp["Employee Name"] || "",
            emp["Position Title"] || "",
            emp["PAF Num"] || "",
            emp["hours"] ? emp["hours"][0] : "",
            emp["hours"] ? emp["hours"][1] : "",
            emp["hours"] ? emp["hours"][2] : "",
            emp["hours"] ? emp["hours"][3] : "",
            emp["hours"] ? emp["hours"][4] : "",
            emp["Total"] || ""
        ].join(",") + "\n";
    });

   
    const sFileName = `${sWeekKey}_Summary.csv`;
    sap.ui.require(["sap/ui/core/util/File"], (File) => {
        File.save(csv, sFileName, "csv", "text/csv");
    });
},

onPress: async function () {

    // Load external libs
    if (!window.html2canvas) {
        await $.getScript("https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js");
    }
    if (!window.jspdf) {
        await $.getScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js");
    }

    const { jsPDF } = window.jspdf;

    // Hide buttons
    this.byId("Button1").setVisible(false);
    this.byId("Button2").setVisible(false);
    await new Promise(r => setTimeout(r, 200));

    // Identify selected week
    const sSelectedWeek = this.byId("idIconTabBar").getSelectedKey();

    // 🔥 CLEAN MAPPING (never fails)
    const tableMap = {
        "Week1": "idTable1",
        "Week2": "idTable2",
        "Week3": "idTable3",
        "Week4": "idTable4"
    };

    const sTableId = tableMap[sSelectedWeek];
    const oTable = this.byId(sTableId);

    if (!oTable) {
        sap.m.MessageToast.show("Table not found for: " + sSelectedWeek);
        return;
    }

    const oTableDom = oTable.getDomRef();
    const oFooterDom = this.byId("approvalsSection").getDomRef();

    // Wrap content
    const wrapper = document.createElement("div");
    wrapper.style.padding = "20px";
    wrapper.appendChild(oTableDom.cloneNode(true));
    wrapper.appendChild(oFooterDom.cloneNode(true));
    document.body.appendChild(wrapper);

    // Convert to PDF
    const canvas = await html2canvas(wrapper, { scale: 2 });
    const imgData = canvas.toDataURL("image/png");

    const pdf = new jsPDF("p", "mm", "a4");
    const imgWidth = 210;
    const imgHeight = canvas.height * imgWidth / canvas.width;

    pdf.addImage(imgData, "PNG", 0, 0, imgWidth, imgHeight);
    pdf.save(sSelectedWeek + "_Summary.pdf");

    document.body.removeChild(wrapper);

    // Restore buttons
    this.byId("Button1").setVisible(true);
    this.byId("Button2").setVisible(true);
}

    });
});
