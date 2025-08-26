function refreshSensorsList(){
    var arrayUniqueSENSORS=Object.values($$("sideTools").sensors)
    $$("sideTools").uniqueSensors=Array.from(new Set(arrayUniqueSENSORS.flat()));
    //$$("comparativePoluents")
    var uniqueSensors2ComboSelector=[];
    $$("sideTools").uniqueSensors.map((uSensor)=>{
        console.warn(uSensor);
        //uniqueSensors2ComboSelector.push({id:uSensor,value:poluents[uSensor].type});
        if(uSensor!=="wskm"){
            uniqueSensors2ComboSelector.push({id:uSensor,value:poluents[uSensor].type});
        }
    });
    $$("comparativePoluents").sensorsObj=uniqueSensors2ComboSelector;
    $$("comparativePoluents").define("options", uniqueSensors2ComboSelector);
    if ($$("sideTools").uniqueSensors.length==0){
        $$("comparativePoluents").setValue('');
        $$("comparativePoluents").disable();
    }else{
        $$("comparativePoluents").enable();
    }
}


function createSideTools() {
    return {
        view: "layout", // Usamos um layout para incluir a caixa de pesquisa
        rows: [
            {
                view: "text", // Caixa de pesquisa
                id: "searchInput", // ID para referência
                placeholder: "Pesquisar...", // Texto de espaço reservado
                on: {
                    onTimedKeyPress: function(obj) {
                        var value =  $$("searchInput").getValue().toLowerCase();
                        const sideTools = $$("sideTools");
                        sideTools.filter(function(obj) {
                            const nameMatch = obj.name ? obj.name.toLowerCase().indexOf(value) !== -1 : false;
                            const idMatch = obj.id ? obj.id.toString().indexOf(value) !== -1 : false;
                            return nameMatch || idMatch;
                        });
                    }
                }
            },
            {
                view: "grouplist",
                id: "sideTools", 
                css: "webix_dark",
                width: 300,
                multiselect: "touch",
                templateBack: "<span class='listGrpStationSelected'>#netw_src#</span>",
                templateGroup: "<span class='listGrpStation'>#netw_src#</span><span class='listGrpStationNum'>#$count#</span>",
                templateItem: function(obj){
                    return `
                    <div class="listStation_container">
                        <div class='listStation_block_l'>
                            <div class='listStation'>${obj.name} </div>
                            <div class='listStation_id'>${obj.id}</div>
                            <div class='listStationType'>${obj.type}</div>
                        </div>
                        <div class='listStation_block_r'>
                            <!--<input type='checkbox' class='system_checkbox' style='margin-right:0px;'>-->
                            <input id=${obj.data_src}_${obj.id} type='checkbox' class='system_checkbox' ${obj.selected ? 'checked' : ''} style='margin-right:0px;'>
                        </div>
                    </div>`;
                },
                scheme: {
                    //$group: "netw_name",
                    $group: 'netw_src',
                    $sort: { by: 'name', dir: "asc" }
                },
                data: [],
                type: {
                    height: 'auto'
                },
                onClick: {
                    "system_checkbox": function(e, id) {
                        const item = this.getItem(id);
                        const checkbox = e.target;
                        if (checkbox.checked) {
                            item.selected = true; // Marcar como selecionado
                            const url = `http://`+window.location.hostname+`/api?type=getsystem&params=[${item.data_src},${id}]`;
                            webix.ajax().get(url, function(textData) {
                                sensors=Object.keys(eval(textData)[0].sensors);
                                //$$("centralContent").define("template", `Dados da API: <pre>${sensors}</pre>`);
                                //$$("centralContent").refresh();
                                $$('sideTools').sensors[item.data_src+"_"+item.id]=sensors;
                                refreshSensorsList();
                                series_list_add({hide_series:1,id:item.id, station:item.name, source:item.data_src, type:item.type});
                                
                                refresh_station_types();
                                $$("sideTools").station_types.push(item.type+" Station");
                                refresh_station_types();
                            });
                        } else {
                            item.selected = false; // Desmarcar
                            comparative_chart_remSeries(item.data_src + "_" + item.id);
                            delete $$('sideTools').sensors[item.data_src + "_" + item.id];
                            series_list_del(item.id);
                            refreshSensorsList();
                            comparative_chart_remSeries(item.data_src + "_" + item.id);
                            delete $$("sideTools").sensors[item.data_src+"_"+item.id];
                            $$("sideTools").station_types.splice($$("sideTools").station_types.indexOf(item.type+" Station"),1);
                            refresh_station_types();
                            // #todo remove serie chart
                        }
                        this.updateItem(id, item);
                        return false; // Previne outros eventos padrão
                    }
                },
                on: {
                    onItemClick: function(id) {
                        const item = this.getItem(id);
                        //$$("centralContent").define("template", `${item.name} (ID: ${id})`);
                        //$$("centralContent").refresh();
                    }
                },
            }
        ]
    };
}

function refresh_station_types(){
    if (typeof($$("sideTools").station_types)==="undefined"){$$("sideTools").station_types=[];}
    function getUniqueStationTypes() {
        return [...new Set($$("sideTools").station_types)];
    }
    $$("sideTools").uniqStation_types=getUniqueStationTypes();
    if($$("sideTools").uniqStation_types.length>0){
        document.getElementById("compartive_types").innerHTML=$$("sideTools").uniqStation_types.join(" - ");
    }else{
        document.getElementById("compartive_types").innerHTML="select the stations from the list";
    }
}

function loadToolsData() {
    const url = "http://"+window.location.hostname+"/api?type=getsystem&params=[all,all,id,netw_name,data_src,name,type]";
    webix.ajax().get(url, function(textData) {
        const items = eval(textData);
        $$("sideTools").items=items;
        const groupedData = items.map(item => {
            return {
            
                id: item.id,       // ID do sistema
                name: item.name,   // Nome do sistema
                netw_name: item.netw_name,
                type: item.type,
                data_src: item.data_src,
                netw_src: `${item.netw_name} - <span class="sidetools-src">${item.data_src}</span>`
            };
        });
        const sideTools = $$("sideTools");
        sideTools.clearAll();  
        sideTools.parse(groupedData);
        $$('sideTools').sensors={};
        $$('sideTools').uniqueSensors=[];
    });
}

/* ######## NOTAS DA SIDE TOOLS ######### */
/*
    $$("sideTools").items           -   Items tal como vêm do servidor
    $$("sideTools").sensors         -   { {data_src}_{id}:{sensor_value} }
    $$("sideTools").uniqueSensors   -   lista da reunião de sensores das estaçõoes selecionadas
*/

function deselectItemCheckbox(itemId) {
    const sideTools = $$("sideTools");
    const item = sideTools.getItem(itemId);
    if (item) {
        item.selected = false; // Desmarcar a checkbox
        sideTools.updateItem(itemId, item); // Atualize o item
    }
}

function sideTools_getItem(itemId){
    return $$("sideTools").getItem(itemId);
}