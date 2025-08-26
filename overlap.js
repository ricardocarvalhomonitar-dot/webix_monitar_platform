// overlap.js
function createOverlapPage() {
    return {
        id:"overlap",
        view: "form",
        rows : [
        {
            view: "form", 
            cols: [
                { view: "datepicker", label: "Início", name: "start_date", labelWidth: 50, width: 200, value:new Date(),format: "%d/%m/%Y"},
                { view: "datepicker", label: "Fim", name: "end_date", labelWidth: 50, width: 200,value:new Date(),format: "%d/%m/%Y"},
                {}
            ]
        },
        { view: "template", id: "centralContent", template: "OVERLAP" },
        
    ]
};
}
