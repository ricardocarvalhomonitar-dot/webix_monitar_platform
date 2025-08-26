function createComparativePage() {
    return {
        id: "comparative",
        //autoheight: true,
        gravity: -1,
        //fillspace: true,
        //height: -1,
        rows: [
            {
                view: "toolbar",
			    height: 90,
                elements: [
                    {
                      id: "ncharts-title",
                      view: "template",      			
                      borderless: true,
                      template: "<div id='main_title' class='css-Title-Header-OF'>Comparative Analysis</div>" +
                      "<div id='compartive_types' class='css-Title-Sub-Header-OF'>select the stations from the list</div>"
                    }
                ]
            },
            {
                view: "form",
                cols: [
                    
                    {
                        view: "datepicker",
                        label: "Início",
                        name: "start_date",
                        id: "start_date",
                        labelWidth: 50,
                        width: 200,
                        value: new Date(),
                        format: "%Y-%m-%d",
                        on: {
                            onChange: function (newDate) {
                                const endDate = $$("end_date").getValue();
                                const startDate = $$("start_date").getValue();
                                if (startDate > endDate) {
                                    webix.message("A data de início não pode ser maior do que a data de fim.");
                                    //$$("_date").setValue(webix.Date.add(newDate, 1, "day"));
                                    $$("start_date").setValue(endDate);
                                }
                            }
                        }
                    },
                    {
                        view: "datepicker",
                        label: "Fim",
                        name: "end_date",
                        id: "end_date",
                        labelWidth: 50,
                        width: 200,
                        value: new Date(),
                        format: "%Y-%m-%d",
                        on: {
                            onChange: function (newDate) {
                                const endDate = $$("end_date").getValue();
                                const startDate = $$("start_date").getValue();
                                if (startDate > endDate) {
                                    webix.message("A data de fim não pode ser menor do que a data de início.");
                                    $$("end_date").setValue(startDate);
                                }
                            }
                        }
                    },
                    {
                        view: "combo", // Adicionando uma select box (combo)
                        label: "Poluente",
                        name: "Poluentes",
                        id: "comparativePoluents",
                        labelWidth: 80,
                        width: 335,
                        options: [],
                        disabled: true,
                        on: {
                            onChange: function (sensor) {
                                console.log("sensor - "+sensor)
                                if ((sensor) == "") {
                                    $$("timePeriod").disable();
                                    $$("timePeriod").setValue('');
                                    document.getElementById("comparative_sensor_show").innerHTML="Unpicked Sensor";
                                } else {
                                    $$("timePeriod").enable();
                                    var sensor_name="";
                                    $$("comparativePoluents").sensorsObj.map((x)=>{
                                        if (x["id"]==sensor){
                                            console.log(x);
                                            sensor_name=x["value"];
                                        }
                                    });
                                    document.getElementById("comparative_sensor_show").innerHTML=sensor_name;
                                    // Adiciona e remove Ln Ld Le Lden
                                    var db_calc = [{ id: "Ln", value: "Night Level"},{ id: "Ld", value: "Daily Level"},{ id: "Le", value: "Eventide Level"},{ id: "Lden", value: "DEN Level"},]
                                    function periodAdd(){ for (i in db_calc){ $$("timePeriod").getPopup().getList().add(db_calc[i]); }}
                                    function periodRMV(){
                                        for (i in db_calc){
                                            $$("timePeriod").getPopup().getList().remove(db_calc[i]["id"])}
                                        }
                                    if($$("comparativePoluents").getValue()=="db"){periodAdd();}
                                    else{
                                        //var options = $$("timePeriod").getPopup().getList().serialize();
                                        time_period=$$("timePeriod").getPopup().getList().serialize().map((s)=>{return s["id"]})
                                        console.log(time_period)
                                        for (i in db_calc){
                                            console.log(db_calc[i]["id"]);
                                            if (time_period.includes(db_calc[i]["id"])){
                                                $$("timePeriod").getPopup().getList().remove(db_calc[i]["id"])
                                                ///sconsole.warn(db_calc[i]["id"]);
                                            }
                                        }
                                    }
                                }
                            },
                        }
                    },
                    {
                        view: "combo", // Adicionando uma select box (combo)
                        label: "Periodo",
                        name: "Periodo",
                        id: "timePeriod",
                        labelWidth: 80,
                        width: 250,
                        disabled: true,
                        options: [
                            { id: "raw", value: "Above de 1 hour"},
                            { id: "1h", value: "Hourly average"},
                            { id: "8h", value: "Eight hourly average"},
                            { id: "1d", value: "Daily average"},
                            { id: "1w", value: "Weekly average"},
                            { id: "1m", value: "Monthly average"},
                            { id: "1y", value: "Annual average"},
                        ],
                        on: {
                            onChange: function (timep) {
                                if ((timep) == "") {
                                    $$("refresh_comparative").hide();
                                    document.getElementById("time_span").innerHTML="No defined time interval | ";
                                } else {
                                    $$("refresh_comparative").show();
                                    document.getElementById("time_span").innerHTML=$$("timePeriod").getText() +" | ";
                                }
                            },
                        }
                    },
                    {
                        view: "text", // Campo de input de texto
                        label: "-threshold", // Etiqueta do campo
                        name: "threshold_below", // Nome do campo
                        id: "threshold_below", // ID do campo
                        labelWidth: 80, // Largura da etiqueta
                        width: 150, // Largura total do componente
                        type: "number", // Apenas números são aceitos
                        disabled: false, // Define se o campo está habilitado ou não
                        css: "no-spinner" // Classe CSS personalizada
                    },
                    {
                        view: "text", // Campo de input de texto
                        label: "+threshold", // Etiqueta do campo
                        name: "threshold_above", // Nome do campo
                        id: "threshold_above", // ID do campo
                        labelWidth: 80, // Largura da etiqueta
                        width: 150, // Largura total do componente
                        type: "number", // Apenas números são aceitos
                        disabled: false, // Define se o campo está habilitado ou não
                        css: "no-spinner" // Classe CSS personalizada
                    },
                    {},
                    {
                        view: "icon",
                        css: "materialIcon csv",
                        tooltip: "Export to CSV",
                        click: function () {
                            comparative_exportCSV();
                        }
                    },
                    {
                        view: "icon",
                        css: "materialIcon png",
                        tooltip: "Export to PNG",
                        click: function () {
                            comparative_exportPNG();
                        }
                    },
                    {
                        view: "icon",
                        css: "materialIcon json",
                        tooltip: "Export to JSON",
                        click: function () {
                            comparative_exportJSON();
                        }
                    },
                    {
                        //id: "getData_comparative_",
                        view: "icon",
                        icon: "mdi mdi-dots-vertical",
                        tooltip: "Export to XLS",
                        css: "comparativeIcons",
                        click: function () {
                            comparative_exportExcel();
                        }
                    }
                ]
            },
            //{ view: "template", id: "centralContent", template: "Selecione uma ferramenta", autoheight: true },
            {
                view: "toolbar",
                id:"analyses_controls",
                height: 60,
                elements: [
                    { width: 45 },
                    {
                        id: "info_comparative",
                        view: "template",
                        borderless: true,
                        template: "<div class='css-Chart-Title-Header-OF' id='comparative_sensor_show'>" + "Unpicked Sensor" + "</div>" +
                            "<div id='time_span' class='css-Chart-Title-Sub-Header-OF'>" + "No defined time interval | number of samples" + "</div>"
                    },
                    {
                        id: "clean_comparative",
                        view: "icon",
                        icon: "mdi mdi-eraser",
                        tooltip: "Removes all series from the graph",
                        css: "comparativeIcons",
                        click:function(){
                            var station_map = new Map(Object.entries($$("sideTools").sensors));
                            station_map.forEach((value,key)=>{
                                if ((comparative_list_Series()).includes(key)){comparative_chart_remSeries(key)}
                                series_list_del(key.split("_")[1]);
                                delete $$("sideTools").sensors[key];
                                refreshSensorsList();
                                deselectItemCheckbox(key.split("_")[1]);
                            });
                            delete station_map;
                            return false;
                        }
                    },
                    {
                        id: "refresh_comparative",
                        view: "icon",
                        icon: "wxi-sync",
                        tooltip: "Refresh graph",
                        css: "comparativeIcons",
                        hidden:true,
                        click: function () {
                            comparative_chart_obj.define_chart_color();
                            while(comparative_chart_obj.series.length) {
                                comparative_chart_obj.series.removeIndex(0).dispose();
                            }
                            /*comparative_chart_obj.series.each(function(serie) {
                                series.dispose();
                            })*/
                            document.getElementById("compartive_types").innerHTML=$$("sideTools").uniqStation_types.join(" - ");
                            getData_Comparative_Chart();
                        }
                    },
                    {
                        id: "note_comparative",
                        view: "icon",
                        icon: "wxi-pencil",
                        //icon: "mdi csv",
                        tooltip: "Options",
                        css: "comparativeIcons",
                        click: function () {
                            //StationGraph.annotator.toggle();
                        }
                    },
                    /*{
                        id: "getData_comparative",
                        view: "icon",
                        icon: "mdi mdi-dots-vertical",
                        tooltip: "Options",
                        css: "comparativeIcons",
                        click: function () {
                            comparative_exportCSV();
                        }
                    },*/
                    { width: 15 }
                ]
            },
            {
                view: "template",
                id: "comparative_chart",
                template: "<div id='comparative_chart' style='width:100%; height:500px;'></div>",
                height: 550,
                on: {
                    onAfterRender: function () {
                        comparative_chart_load();
                    }
                }
            },
            {
                view: "datatable",
                id: "series_list_table",
                css: "series_list_table",
                columns: [
                    {
                        id: "hide_series",
                        header: { content: "masterCheckbox" },
                        template: "{common.checkbox()}",
                        width: 50,
                    },
                    { id: "id", header: "ID", width: 205 },
                    { id: "station", header: "Station", fillspace: true },
                    { id: "source", header: "Source", width: 150 },
                    { id: "type", header: "type", width: 150 },
                    { id: "value", header: "Value", width: 100 },
                    {
                        id: "rm",header: "",
                        width: 50,
                        template: "<span class='webix_icon mdi mdi-delete mdi-24px' style='cursor:pointer;margin-top:6px;'></span>"
                    },
                    {
                        width: 50,
                        id: "colors",header: "",
                        template: "<span class='webix_icon mdi mdi-dots-horizontal mdi-24px' style='cursor:pointer;margin-top:6px;'></span>",
                    },
                ],
                data: [
                ],
                scroll: false,
                gravity: 1,
                autoheight: true,
                resizeColumn: true,
                on:{
                    onCheck:function(rowId, colId, state){
                        if (state==1){
                            comparative_unhideSeries($$("series_list_table").getItem(rowId).source+"_"+rowId);
                        }else{
                            comparative_hideSeries($$("series_list_table").getItem(rowId).source+"_"+rowId);
                        }
                    },
                },
                onClick: {
                    "mdi-delete": function (e, id) {
                        if(typeof(id)!=="undefined"){
                            var item_row=$$("series_list_table").getItem(id);
                            var chart_id=item_row["source"]+"_"+item_row["id"];
                            //ddocument.getElementById(chart_id).click();
                            this.remove(id);
                            comparative_chart_remSeries(chart_id);
                            deselectItemCheckbox(id);
                            delete $$('sideTools').sensors[chart_id];
                            refreshSensorsList();
                            $$("sideTools").station_types.splice($$("sideTools").station_types.indexOf(item_row["type"]+" Station"),1);
                            refresh_station_types();
                            return false;
                        }
                    }
                },
            },{}
        ]
    };
}

function series_list_add(data){
    const table = $$("series_list_table");
    table.add(data);
}

function series_list_list() {
    const table = $$("series_list_table");
    const tableData = [];
    table.data.each(function(item) {
        tableData.push(item);
    });
    return tableData;
}
//{ id: 1, station: "Station A", source: "Sensor X", value: 45 }
function series_list_del(rowId) {
    const table = $$("series_list_table");
    if (table.exists(rowId)) {
        table.remove(rowId);
        console.log(`Linha com ID ${rowId} removida.`);
    } else {
        console.log(`Linha com ID ${rowId} não encontrada.`);
    }
}

function updateCellStyle(id, color) {
    var item = $$("series_list_table").getItem(id);
    if (item) {
        item.$cellCss = item.$cellCss || {};
        item.$cellCss.id = { "background-color": color,"border-radius":"18px"};
        //item.$cellCss.id = { "background-color": color};
        //item.$cellCss.id = {"border-radius":"18px"};
        $$("series_list_table").updateItem(id); 
    }
}

function series_colorize_list(){
    //updateCellStyle("64c8c5af678ea00020feeddd", "#ccddff");
    function getSeriesByName(chart, seriesName) {
        return chart.series.values.find(function(series) {
            return series.get("name") === seriesName;
        });
    }
    var series=series_list_list()
    series.map((sg)=>{
        var s=getSeriesByName(comparative_chart_obj, sg["source"]+"_"+sg["id"]);
        if (typeof(s)!="undefined"){
            var color = getSeriesByName(comparative_chart_obj,sg["source"]+"_"+sg["id"]).get("stroke").toCSSHex();
            updateCellStyle(sg["id"],color);
        }
    });   
}