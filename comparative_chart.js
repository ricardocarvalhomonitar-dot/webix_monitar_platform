async function find_station_nameByID(src,id){
    $$("sideTools").items.map((i)=>{
        if (id===i.id && src===i.data_src){
            console.log(i);
            console.log(i.name);
            return i.name;
        }
    });
}

function getData_Comparative_Chart() {
    var comparative_poluent = $$("comparativePoluents").getValue();
    var comparative_time_period = $$("timePeriod").getValue();
    var comparative_datei = $$("start_date").getText();
    var comparative_datef = $$("end_date").getText();

    console.log(comparative_datei, comparative_datef);
    console.log(comparative_poluent, comparative_time_period);
    //http://161.35.201.208/api?type=getdata&params=[monitar,577fd5e60b4d9dce249af731,2024-10-28T00:00,2024-10-29T23:59,at]
    var url=[];
    Object.keys($$("sideTools").sensors).map((k)=>{
        if ($$("sideTools").sensors[k].includes(comparative_poluent)){
            //url.push("http://161.35.201.208/api?type=getdata&params=["+k.split("_")[0]+","+k.split('_')[1]+","+comparative_datei+"T00:00,"+comparative_datef+"T23:59,"+comparative_poluent+"]");
            url.push(""+window.location.origin+"/api?type=getdata&params=["+k.split("_")[0]+","+k.split('_')[1]+","+comparative_datei+"T00:00,"+comparative_datef+"T23:59,"+comparative_poluent+"]");
        }else{
            updateCellStyle(k.split("_")[1], "#ffffff");
        }
    })
    url.map((u)=>{console.log(u)
        comparative_fetchData(u);
    }); 
}

function avg1h(data) {
    const select_poluent = $$("comparativePoluents").getValue();
    var decimalPlaces = poluents[select_poluent]["decimalPlaces"];
   
    data = roundPollutants(data);
        return Object.values(data.reduce((acc, item) => {
            const hour = new Date(item.dt).setMinutes(0, 0, 0);
            if (!acc[hour]) {
                acc[hour] = { hour, values: [] };
            }
            acc[hour].values.push(item[select_poluent]);
            return acc;
        }, {})).map(group => {
            if (select_poluent === "ra") {
                const cumulativeValue = group.values.reduce((sum, value) => sum + value, 0);
                //return { dt: group.hour, [select_poluent]: Math.round(cumulativeValue * 10) / 10 };
                return { dt: group.hour, [select_poluent]: cumulativeValue };
            }
            if (select_poluent === "db") {
                // Média logarítmica para valores em dB
                const logSum = group.values.reduce((sum, value) => sum + Math.pow(10, value / 10), 0);
                const logAverage = 10 * Math.log10(logSum / group.values.length);
                return { 
                    dt: group.hour, 
                    [select_poluent]: Math.round(logAverage * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces) 
                };
            }
            const sum = group.values.reduce((sum, value) => sum + value, 0);
            const average = sum / group.values.length;
            if (!isNaN(average)) {
                //return { dt: group.hour, [select_poluent]: Math.round(average * 10) / 10 };
                //Math.round(item[key] * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces);
                return { dt: group.hour, [select_poluent]: Math.round(average * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces)};
                //return { dt: group.hour, [select_poluent]: average};
            }
        }).filter(Boolean);
}

function avg1d(data) {
    const datah = avg1h(data); // Obtemos as médias horárias
    const select_poluent = $$("comparativePoluents").getValue();
    var decimalPlaces = poluents[select_poluent]["decimalPlaces"];
    
    const dailyAverage = datah.reduce((acc, item) => {
            const date = new Date(item.dt).setHours(0, 0, 0, 0); // Calculando o timestamp para o início do dia
            if (!acc[date]) {
                acc[date] = { total: 0, count: 0, logSum: 0 }; // Inicializando total, count e logSum para cada data
            }
            if (select_poluent === "ra") {
                acc[date].total += item[select_poluent];
            } else if (select_poluent === "db") {
                acc[date].logSum += Math.pow(10, item[select_poluent] / 10);  // Convertendo os valores para escala linear
                acc[date].count += 1; // Contando o número de entradas
            } else {
                acc[date].total += item[select_poluent];
                acc[date].count += 1;
            }
        return acc;
    }, {});

    return Object.entries(dailyAverage).map(([date, { total, count, logSum }]) => {
        if (select_poluent === "ra") {
            // Para "ra", retorna o valor cumulativo diário sem dividir pela contagem
            return { dt: Number(date), [select_poluent]: Math.round(total * 10) / 10 };
        } else if (select_poluent === "db") {
            // Para "db", calcula a média logarítmica
            const logAverage = 10 * Math.log10(logSum / count);  // Calculando a média logarítmica
            return { 
                dt: Number(date), 
                [select_poluent]: Math.round(logAverage * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces)
            };
        } else {
            // Para outros poluentes, retorna a média diária
            const average = total / count;
            return { 
                dt: Number(date), 
                [select_poluent]: Math.round(average * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces)
            };
        }
    });
}

function avgLn(data) {
    const datah = avg1h(data); // Obtemos as médias horárias
    const select_poluent = $$("comparativePoluents").getValue();
    const decimalPlaces = poluents[select_poluent]["decimalPlaces"];
    
    const filteredData = datah.filter(item => {
        const hour = new Date(item.dt).getHours();
        return hour > 23 || hour <= 7;
    });

    const dailyAverage = filteredData.reduce((acc, item) => {
        const date = new Date(item.dt);
        const effectiveDate = date.getHours() >= 23 
            ? new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1) 
            : date;
        const dayKey = effectiveDate.setHours(0, 0, 0, 0); // Chave para o início do dia

        if (!acc[dayKey]) {
            acc[dayKey] = { logSum: 0, count: 0 }; // Inicializando logSum e count
        }

        acc[dayKey].logSum += Math.pow(10, item[select_poluent] / 10); // Escala linear
        acc[dayKey].count += 1; // Contando entradas

        return acc;
    }, {});

    return Object.entries(dailyAverage).map(([date, { logSum, count }]) => {
        const logAverage = 10 * Math.log10(logSum / count); // Média logarítmica
        return { 
            dt: Number(date), 
            [select_poluent]: Math.round(logAverage * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces)
        };
    });
}

function avgLd(data) {
    const datah = avg1h(data); // Obtemos as médias horárias
    const select_poluent = $$("comparativePoluents").getValue();
    const decimalPlaces = poluents[select_poluent]["decimalPlaces"];
    
    // Filtrar os dados para considerar apenas valores entre 07:00 e 19:00
    const filteredData = datah.filter(item => {
        const hour = new Date(item.dt).getHours();
        return hour > 7 && hour <= 19;
    });

    const dailyAverage = filteredData.reduce((acc, item) => {
        const date = new Date(item.dt);
        const dayKey = date.setHours(0, 0, 0, 0); // Chave para o início do dia

        if (!acc[dayKey]) {
            acc[dayKey] = { logSum: 0, count: 0 }; // Inicializando logSum e count
        }

        acc[dayKey].logSum += Math.pow(10, item[select_poluent] / 10); // Escala linear
        acc[dayKey].count += 1; // Contando entradas

        return acc;
    }, {});

    // Gerar as médias logarítmicas diárias
    return Object.entries(dailyAverage).map(([date, { logSum, count }]) => {
        const logAverage = 10 * Math.log10(logSum / count); // Média logarítmica
        return { 
            dt: Number(date), 
            [select_poluent]: Math.round(logAverage * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces)
        };
    });
}

function avgLe(data) {
    const datah = avg1h(data); // Obtemos as médias horárias
    const select_poluent = $$("comparativePoluents").getValue();
    const decimalPlaces = poluents[select_poluent]["decimalPlaces"];
    
    // Filtrar os dados para considerar apenas valores entre 19:00 e 23:00
    const filteredData = datah.filter(item => {
        const hour = new Date(item.dt).getHours();
        return hour > 19 && hour <= 23;
    });

    const dailyAverage = filteredData.reduce((acc, item) => {
        const date = new Date(item.dt);
        const dayKey = date.setHours(0, 0, 0, 0); // Chave para o início do dia

        if (!acc[dayKey]) {
            acc[dayKey] = { logSum: 0, count: 0 }; // Inicializando logSum e count
        }

        acc[dayKey].logSum += Math.pow(10, item[select_poluent] / 10); // Escala linear
        acc[dayKey].count += 1; // Contando entradas

        return acc;
    }, {});

    // Gerar as médias logarítmicas para o período
    return Object.entries(dailyAverage).map(([date, { logSum, count }]) => {
        const logAverage = 10 * Math.log10(logSum / count); // Média logarítmica
        return { 
            dt: Number(date), 
            [select_poluent]: Math.round(logAverage * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces)
        };
    });
}

function avgLden(data) {
    const LdData = avgLd(data);  // Média diurna (7h-19h)
    const LeData = avgLe(data);  // Média de entardecer (19h-23h)
    const LnData = avgLn(data);  // Média noturna (23h-7h)

    const factorDay = 13;     // Fator de ponderação para o período diurno
    const factorEvening = 3;  // Fator de ponderação para o entardecer
    const factorNight = 8;    // Fator de ponderação para o período noturno

    const decimalPlaces = 2;  // Definir quantas casas decimais

    const LdenResults = [];

    // Para cada dia, calcular o Lden com base nas médias diárias de cada período
    LdData.forEach((ldItem, idx) => {
        const Ld = ldItem[Object.keys(ldItem)[1]] || 0;  // Pegando Ld ou 0
        const Le = LeData[idx] ? LeData[idx][Object.keys(LeData[idx])[1]] : 0;  // Pegando Le ou 0
        const Ln = LnData[idx] ? LnData[idx][Object.keys(LnData[idx])[1]] : 0;  // Pegando Ln ou 0

        // Calculando Lden
        const Lden = 10 * Math.log10(
            (1 / 24) * (
                factorDay * Math.pow(10, Ld / 10) + 
                factorEvening * Math.pow(10, (Le + 5) / 10) + 
                factorNight * Math.pow(10, (Ln + 10) / 10)
            )
        );

        // Adicionar ao array de resultados
        LdenResults.push({
            dt: ldItem.dt, // Data do item
            Lden: Math.round(Lden * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces)  // Arredondando Lden para 2 casas decimais
        });
    });

    // Retorna o array de resultados
    console.warn(LdenResults)
    return LdenResults;
}

function avgLden(data) {
    const LdData = avgLd(data);  // Média diurna (7h-19h)
    const LeData = avgLe(data);  // Média de entardecer (19h-23h)
    const LnData = avgLn(data);  // Média noturna (23h-7h)

    const factorDay = 13;     // Fator de ponderação para o período diurno
    const factorEvening = 3;  // Fator de ponderação para o entardecer
    const factorNight = 8;    // Fator de ponderação para o período noturno

    const decimalPlaces = 2;  // Definir quantas casas decimais

    const LdenResults = [];

    // Para cada dia, calcular o Lden com base nas médias diárias de cada período
    LdData.forEach((ldItem, idx) => {
        const Ld = ldItem[Object.keys(ldItem)[1]] || 0;  // Pegando Ld ou 0
        const Le = LeData[idx] ? LeData[idx][Object.keys(LeData[idx])[1]] : 0;  // Pegando Le ou 0
        const Ln = LnData[idx] ? LnData[idx][Object.keys(LnData[idx])[1]] : 0;  // Pegando Ln ou 0

        // Calculando Lden
        const Lden = 10 * Math.log10(
            (1 / 24) * (
                factorDay * Math.pow(10, Ld / 10) + 
                factorEvening * Math.pow(10, (Le + 5) / 10) + 
                factorNight * Math.pow(10, (Ln + 10) / 10)
            )
        );

        // Adicionar ao array de resultados, substituindo "Lden" por "db"
        LdenResults.push({
            dt: ldItem.dt, // Data do item
            db: Math.round(Lden * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces)  // Arredondando Lden para 2 casas decimais e alterando chave para "db"
        });
    });
    return LdenResults;
}

function avg8h(data) {
    const datah = avg1h(data); // Obter médias horárias
    const select_poluent = $$("comparativePoluents").getValue();
    var decimalPlaces = poluents[select_poluent]["decimalPlaces"];
    const octoHourlyAverage = [];

    // Iterar por cada entrada de dados horários para calcular a média das últimas 8 horas
    for (let i = 0; i < datah.length; i++) {
        const currentItem = datah[i];
        const currentTime = new Date(currentItem.dt).getTime();

        let total = 0;
        let logSum = 0;
        let count = 0;

        // Somar os valores das últimas 8 horas (inclusive a atual)
        for (let j = Math.max(0, i - 7); j <= i; j++) {
            const prevItem = datah[j];
            if (prevItem && prevItem[select_poluent] !== undefined) {
                if (select_poluent === "db") {
                    // Soma logarítmica para dB
                    logSum += Math.pow(10, prevItem[select_poluent] / 10);
                } else {
                    // Soma cumulativa ou aritmética
                    total += prevItem[select_poluent];
                }
                count++;
            }
        }

        if (count > 0) {
            if (select_poluent === "ra") {
                // Soma cumulativa para "ra"
                octoHourlyAverage.push({ 
                    dt: currentTime, 
                    [select_poluent]: Math.round(total * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces) 
                });
            } else if (select_poluent === "db") {
                // Média logarítmica para "db"
                const logAverage = 10 * Math.log10(logSum / count);
                octoHourlyAverage.push({ 
                    dt: currentTime, 
                    [select_poluent]: Math.round(logAverage * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces) 
                });
            } else {
                // Média aritmética para outros poluentes
                const average = total / count;
                octoHourlyAverage.push({ 
                    dt: currentTime, 
                    [select_poluent]: Math.round(average * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces) 
                });
            }
        }
    }

    return octoHourlyAverage;
}

function avg1w(data) {
    const dailyData = avg1d(data);  // Assumimos que avg1d calcula a média diária
    const select_poluent = $$("comparativePoluents").getValue();
    var decimalPlaces = poluents[select_poluent]["decimalPlaces"];
    const weeklyData = dailyData.reduce((acc, item) => {
        const weekStart = new Date(item.dt);
        weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1);  // Define o início da semana (segunda-feira)
        weekStart.setHours(0, 0, 0, 0);
        const weekKey = weekStart.getTime();

        if (!acc[weekKey]) {
            acc[weekKey] = { dt: weekKey, values: [] };
        }
        acc[weekKey].values.push(item[select_poluent]);
        return acc;
    }, {});

    return Object.values(weeklyData).map(group => {
        const sum = group.values.reduce((sum, value) => sum + value, 0);
        
        if (select_poluent === "ra") {
            // Para o poluente "ra", retorna a soma cumulativa semanal
            return { dt: group.dt, [select_poluent]: sum };
        } else {
            // Para outros poluentes, calcula a média semanal
            const average = sum / group.values.length;
            if (!isNaN(average)) {
                return { dt: group.dt, [select_poluent]: Math.round(average * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces)};
                //return { dt: group.dt, [select_poluent]: Math.round(average * 10) / 10 };
            }
        }
    }).filter(Boolean);  // Remove itens indefinidos
}

function avg1m(data) {
    const dailyData = avg1d(data);  // Assumimos que avg1d calcula a média diária
    const select_poluent = $$("comparativePoluents").getValue();
    var decimalPlaces = poluents[select_poluent]["decimalPlaces"];

    const monthlyData = dailyData.reduce((acc, item) => {
        const monthStart = new Date(item.dt);
        monthStart.setDate(1);  // Define o início do mês
        monthStart.setHours(0, 0, 0, 0);
        const monthKey = monthStart.getTime();

        if (!acc[monthKey]) {
            acc[monthKey] = { dt: monthKey, values: [], logSum: 0, count: 0 };
        }
        acc[monthKey].values.push(item[select_poluent]);
        if (select_poluent === "db") {
            acc[monthKey].logSum += Math.pow(10, item[select_poluent] / 10); 
            acc[monthKey].count += 1;
        }

        return acc;
    }, {});

    return Object.values(monthlyData).map(group => {
        if (select_poluent === "ra") {
            const sum = group.values.reduce((sum, value) => sum + value, 0);
            return { dt: group.dt, [select_poluent]: Math.round(sum * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces) };
        } else if (select_poluent === "db") {
            const logAverage = 10 * Math.log10(group.logSum / group.count);
            return { 
                dt: group.dt, 
                [select_poluent]: Math.round(logAverage * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces)
            };
        } else {
            const sum = group.values.reduce((sum, value) => sum + value, 0);
            const average = sum / group.values.length;
            return { 
                dt: group.dt, 
                [select_poluent]: Math.round(average * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces)
            };
        }
    }).filter(Boolean);
}

function avg1y(data) {
    const dailyData = avg1d(data);  // Assumimos que avg1d calcula a média diária
    const select_poluent = $$("comparativePoluents").getValue();
    var decimalPlaces = poluents[select_poluent]["decimalPlaces"];
    
    const yearlyData = dailyData.reduce((acc, item) => {
        const year = new Date(item.dt).getFullYear();  // Obtém o ano
        if (!acc[year]) {
            acc[year] = { 
                dt: new Date(year, 0, 1).getTime(), 
                values: [], 
                logSum: 0, 
                count: 0 
            };  // Define o início do ano
        }
        
        acc[year].values.push(item[select_poluent]);
        
        // Para "db", calcula a soma logarítmica e incrementa o contador
        if (select_poluent === "db") {
            acc[year].logSum += Math.pow(10, item[select_poluent] / 10);
            acc[year].count += 1;
        }
        
        return acc;
    }, {});

    return Object.values(yearlyData).map(group => {
        if (select_poluent === "ra") {
            // Para o poluente "ra", retorna a soma cumulativa anual
            const sum = group.values.reduce((sum, value) => sum + value, 0);
            return { dt: group.dt, [select_poluent]: Math.round(sum * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces) };
        } else if (select_poluent === "db") {
            // Para "db", calcula a média logarítmica anual
            const logAverage = 10 * Math.log10(group.logSum / group.count);
            return { 
                dt: group.dt, 
                [select_poluent]: Math.round(logAverage * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces)
            };
        } else {
            // Para outros poluentes, calcula a média aritmética anual
            const sum = group.values.reduce((sum, value) => sum + value, 0);
            const average = sum / group.values.length;
            return { 
                dt: group.dt, 
                [select_poluent]: Math.round(average * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces)
            };
        }
    }).filter(Boolean);  // Remove itens indefinidos
}

function roundPollutants(data) {
    var poluentCode = $$("comparativePoluents").getValue();
    var decimalPlaces = poluents[poluentCode]["decimalPlaces"];
    return data.map(item => {
        for (let key in item) {
            if (key !== 'dt') {
                item[key] = Math.round(item[key] * Math.pow(10, decimalPlaces)) / Math.pow(10, decimalPlaces);
            }
        }
        return item;
    });
}

function avg(data){
    $$("series_list_table").getHeaderNode("hide_series").children[0].checked=true;
    var comparative_time_period = $$("timePeriod").getValue();
    switch (comparative_time_period) {
        case "1h":
            return avg1h(data);
            break;
        case "8h":
            return avg8h(data);
            break;
        case "1d":
            return avg1d(data);
            break;
        case "Ln":
            return avgLn(data);
            break;
        case "Ld":
            return avgLd(data);
            break;
        case "Le":
            return avgLe(data);
            break;
        case "Lden":
            return avgLden(data);
            break;
        case "1w":
            return avg1w(data);
            break;
        case "1m":
            return avg1m(data);
            break;
        case "1y":
            return avg1y(data);
            break;
        case "raw":
            return roundPollutants(data);
            break;
    }
}

function convertAllDatesToLocal(data) {
    return data.map(item => {
        const convertedItem = { ...item };  
        convertedItem.dt = convertUTCToLocal(convertedItem.dt);  
        return convertedItem;
    });
}


function convertUTCToLocal(timestamp) {
    const utcDate = new Date(timestamp);
    const localTimestamp = utcDate.getTime() - utcDate.getTimezoneOffset() * 60000; 
    return localTimestamp;
}

async function comparative_fetchData(url){
    console.log(url);
    if ($$("timePeriod").getValue()==="8h"){
        function subtractOneDay(dateTimeString) {
            const date = new Date(dateTimeString);
            date.setDate(date.getDate() - 1);
            return date.toISOString().slice(0, 16);
        }
        var url_array=url.split(",");
        var datai = url.split(",")[2];
        url_array[2]=subtractOneDay(datai);
        url = url_array.join(",");
    }
    if ($$("timePeriod").getValue() === "Ln" || $$("timePeriod").getValue() === "Lden") {
        function subtractTwoHours(dateTimeString) {
            const date = new Date(dateTimeString);
            date.setHours(date.getHours() - 2); // Subtrai 2 horas
            return date.toISOString().slice(0, 16); // Retorna no formato "AAAA-MM-DDTHH:mm"
        }
        var url_array = url.split(",");
        var datai = url.split(",")[2];
        url_array[2] = subtractTwoHours(datai); // Subtrai 2 horas do valor da data
        url = url_array.join(","); // Recria a URL com a nova data
    }
    
    var src_id=url.split("[")[1].split(",").slice(0,2);
    var sysName = src_id.join("_");
    //console.log(src_id[0],src_id[1]);
    //var sysName=find_station_nameByID(src_id[0],src_id[1]);
    //console.log(sysName);
    var comparative_time_period = $$("timePeriod").getValue();
    let processedDat;
    var dttm = $$("timePeriod").getValue();
    try {
        const response = await webix.ajax().get(url);
        const robj = eval(response.text());
        
        processedData = robj.map(item => ({
            ...item,
            dt: convertIsoDateToTimestamp(item.dt)
        }));
    } catch (error) {
        webix.message("Não posivel obter dados da estação.");
        return;
    }

    var processedData=convertAllDatesToLocal(processedData);
    const select_poluent = $$("comparativePoluents").getValue();
    //const filteredData = processedData.filter(item => item[select_poluent] !== undefined && item[select_poluent] !== "");
    //processedData=avg(processedData.filter(item => item[select_poluent] !== undefined && item[select_poluent] !== ""));
    thresholdBelow=$$('threshold_below').getValue();
    thresholdAbove=$$('threshold_above').getValue();
    processedData = avg(
        processedData.filter(item => 
            item[select_poluent] !== undefined && 
            item[select_poluent] !== "" && 
            (thresholdBelow === "" || item[select_poluent] > parseFloat(thresholdBelow)) &&
            (thresholdAbove === "" || item[select_poluent] < parseFloat(thresholdAbove))
        )
    );
    
    function removeOldestDay() {
        for (let i = 0; i <= 23; i++) {
            processedData.splice(0,1);
        }
        return processedData;
    }

    if (($$("timePeriod").getValue()==="8h")){processedData = removeOldestDay()}
        
    comparative_chart_addSeries(sysName,$$("comparativePoluents").getValue(),processedData);
    series_colorize_list();
}

function convertIsoDateToTimestamp(isoDateString) {
    var cleanDateString = isoDateString.replace(/^isoDate\((.*)\)$/, '$1');
    var date = new Date(cleanDateString);
    return date.getTime();
}

function convertTimestampToIsoDate(timestamp) {
    var date = new Date(timestamp);
    var year = date.getFullYear();
    var month = String(date.getMonth() + 1).padStart(2, '0'); // Meses começam em 0
    var day = String(date.getDate()).padStart(2, '0');
    var hours = String(date.getHours()).padStart(2, '0');
    var minutes = String(date.getMinutes()).padStart(2, '0');
    return `isoDate(${year}-${month}-${day}T${hours}:${minutes})`;
}


var d=[];
//data.map((p)=>{d.push({date:convertIsoDateToTimestamp(p['dt']),value:p['at']})});
let comparative_chart_obj;
let comparative_chart_root;
function comparative_chart_load() {
    am5.ready(function () {
        var root = am5.Root.new("comparative_chart");
        comparative_chart_root = root;
        root.setThemes([
            am5themes_Animated.new(root)
        ]);
        var chart = root.container.children.push(
            am5xy.XYChart.new(root, {
                panX: false,
                panY: false,
                wheelX: "none",
                wheelY: "zoomX",
                layout: root.verticalLayout,
                //maxTooltipDistance: 0,
                paddingLeft: 0.1,
                strictMinMax: true,
                //maxDeviation: 0.01,
                //maxZoomCount:0.01,
                //minZoomLevel: 0.5,  //deflault is x2
                //maxZoomLevel: 16    //deflault is x2
        }));
        chart.define_chart_color=define_chart_color
        
        /*let exporting = am5plugins_exporting.Exporting.new(root, {
            menu: am5plugins_exporting.ExportingMenu.new(root, {}),
            filePrefix: "myChart"
        });*/

        chart.exporting = am5plugins_exporting.Exporting.new(comparative_chart_root, {
            filePrefix: "chart_data",
            menu: am5plugins_exporting.ExportingMenu.new(comparative_chart_root, {})
        });

        comparative_chart_obj=chart;
        var cursor = chart.set("cursor", am5xy.XYCursor.new(root, {
            behavior: "zoomX"
        }));
        cursor.lineY.set("visible", false);

        let xAxis = chart.xAxes.push(
            am5xy.GaplessDateAxis.new(root, {
              baseInterval: { timeUnit: "minute", count: 1 },
              renderer: am5xy.AxisRendererX.new(root, {})
            })
          );

        var yAxis = chart.yAxes.push(am5xy.ValueAxis.new(root, {
            renderer: am5xy.AxisRendererY.new(root, {})
        }));

        var scrollbar = am5xy.XYChartScrollbar.new(root, {
            orientation: "horizontal",
            height: 50
        });

        chart.set("scrollbarX", scrollbar);
/*
        xAxis.set("tooltip", am5.Tooltip.new(root, {
            themeTags: ["axis"],
            labelText: "{dt.formatDate('yyyy-MM-dd')}"
        }))
*/
        xAxis.set("tooltip", am5.Tooltip.new(root, {
            themeTags: ["axis"]
          }));

        var sbxAxis = scrollbar.chart.xAxes.push(
            am5xy.DateAxis.new(root, {
                groupData: true,
                groupIntervals: [
                    { timeUnit: "year", count: 1 },
                    { timeUnit: "month", count: 1 },
                    { timeUnit: "week", count: 1 },
                    { timeUnit: "day", count: 1 },
                    { timeUnit: "hour", count: 1 }],
                baseInterval: { timeUnit: "minute", count: 1 },
                renderer: am5xy.AxisRendererX.new(root, {
                    minorGridEnabled: true,
                    opposite: true,
                    strokeOpacity: 0
                })
            })
        );

        var sbyAxis = scrollbar.chart.yAxes.push(
            am5xy.ValueAxis.new(root, {
                renderer: am5xy.AxisRendererY.new(root, {})
            })
        );

        var legend = chart.children.push(am5.Legend.new(root, {
            centerX: am5.percent(50),
            x: am5.percent(50),
            y: am5.percent(100),
            layout: am5.HorizontalLayout.new(root, {})
        }));
        
        chart.appear(1000, 100);
    }
    );

}

function comparative_chart_addSeries(name, dataField, data7) {
    console.log(name);

    var xAxis = comparative_chart_obj.xAxes.getIndex(0);
    var yAxis = comparative_chart_obj.yAxes.getIndex(0);
    var series = comparative_chart_obj.series.push(am5xy.LineSeries.new(comparative_chart_obj.root, {
        name: name,
        xAxis: xAxis,
        yAxis: yAxis,
        valueYField: dataField,
        valueXField: "dt",
        tooltip: am5.Tooltip.new(comparative_chart_obj.root, {
            //labelText: "{name}: {valueY}"
            labelText: "{valueY}"
        })
    }));
    series.get("tooltip").label.set("interactive", true);
    series.data.setAll(data7);
    //xAxis
    series.appear(1000,100);
    //return;
}

function comparative_chart_remSeries(serie_name_remove) {
    var series = comparative_list_Series();
    var serie_index_remove = series.indexOf(serie_name_remove);
    if (serie_index_remove !== -1 && comparative_chart_obj.series.getIndex(serie_index_remove)) {
        comparative_chart_obj.series.removeIndex(serie_index_remove);
        webix.message(`Série '${serie_name_remove}' removida com sucesso.`);
        return;
    } else {return;}
}

function comparative_list_Series() {
    seriesList=comparative_chart_obj.series._values;
    var foundSeries=[]
    seriesList.forEach((series, index) => {
        foundSeries.push(series._settings.name)
    });
    return foundSeries;
}

//const seriesToRemove = comparative_chart_obj.series.getIndex(0); // Obtém a primeira série
//removeSeriesByReference(seriesToRemove); // Remove a série pela referência;

function comparative_hideSeries(seriesName) {
    comparative_chart_obj.series.each((series) => {
        if (series.get("name") === seriesName) {
            series.hide();
        }
    });
}

function comparative_unhideSeries(seriesName) {
    comparative_chart_obj.series.each((series) => {
        if (series.get("name") === seriesName) {
            series.show();
        }
    });
}


function comparative_exportExcel() {
    // Cria uma lista com todos os dados das séries
    let seriesData = [];
    let header_sources = ["Data sources"];
    let header_ids = ["station IDs"];
    let header_name = ["station Name"];

    // Itera sobre todas as séries no gráfico
    comparative_chart_obj.series.each(function (series) {
        header_sources.push(series.get("name").split("_")[0]);
        header_ids.push(series.get("name").split("_")[1]);
        header_name.push(sideTools_getItem(series.get("name").split("_")[1]).name);
    });

    // Agora criamos um array para os dados que vamos inserir na planilha
    let sheetData = [];
    sheetData.push(header_sources);
    sheetData.push(header_ids);
    sheetData.push(header_name);

    // Obtém os dados da primeira série como base (assumindo que todas as séries têm a mesma quantidade de dados)
    let data = comparative_chart_obj.series.getIndex(0).dataItems;

    data.forEach(function (dataItem, index) {
        // Cria uma linha com a data e os valores das séries
        let row = [];

        // Converte a data e hora para string no formato "DD/MM/YYYY HH:MM:SS"
        let dateTimeObj = new Date(dataItem.get("valueX"));
        let dateTime = dateTimeObj.toLocaleDateString("en-GB") + " " + dateTimeObj.toLocaleTimeString("en-GB");

        row.push(dateTime);  // Não colocar aspas

        // Para cada série, adiciona o valor correspondente à linha
        comparative_chart_obj.series.each(function (series) {
            let value = series.dataItems[index] ? series.dataItems[index].get("valueY") : undefined;
            // Se o valor for undefined, coloca uma célula em branco
            row.push(value !== undefined ? String(value).replace(".", ",") : "");  // Substitui undefined por uma célula em branco
        });

        sheetData.push(row);
    });

    // Cria um workbook com os dados
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(sheetData);

    // Adiciona a aba ao workbook
    XLSX.utils.book_append_sheet(wb, ws, "Chart Data");

    // Exporta para o arquivo Excel
    XLSX.writeFile(wb, "chart_data.xlsx");
}



function comparative_exportCSV() {
    let csvContent = "data:text/csv;charset=utf-8,";
    let header = ["\"DateTime\""];
    var header_sources=["\"Data sources\""];
    var header_ids =["\"station IDs\""];
    var header_name =["\"station Name\""];
    comparative_chart_obj.series.each(function (series) {
        header_sources.push("\"" + series.get("name").split("_")[0] + "\"");
        header_ids.push("\"" + series.get("name").split("_")[1] + "\"");
        //header.push("\"" + series.get("name") + "\""); 
        header_name.push("\"" + sideTools_getItem(series.get("name").split("_")[1]).name + "\"");
    });
    csvContent +=header_sources.join(",") + "\n";
    csvContent +=header_ids.join(",") + "\n";
    csvContent +=header_name.join(",") + "\n";
    //csvContent += header.join(",") + "\n";


    let data = comparative_chart_obj.series.getIndex(0).dataItems;
    console.log(dd=data);
    data.forEach(function (dataItem, index) {
        // Converte a data e a hora para string no formato "DD/MM/YYYY HH:MM:SS"
        let dateTimeObj = new Date(dataItem.get("valueX"));
        let dateTime = dateTimeObj.toLocaleDateString("en-GB") + " " + dateTimeObj.toLocaleTimeString("en-GB");

        let row = ["\"" + dateTime + "\""];  // Data e hora entre aspas
        comparative_chart_obj.series.each(function (series) {
            let value = series.dataItems[index] ? series.dataItems[index].get("valueY") : "";
            //let value = series.dataItems[index].get("valueY");
            //if (typeof value === "number") {value = value.toString().replace(".", ",");}
            row.push("\"" + String(value).replace(".",",") + "\"");  // Valor entre aspas
        });
        csvContent += row.join(",") + "\n"; 
    });

    // Gera e baixa o arquivo CSV
    let encodedUri = encodeURI(csvContent);
    let link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "chart_data.csv");
    document.body.appendChild(link); // Necessário para o Firefox
    link.click();
    document.body.removeChild(link);
}


function comparative_exportJSON() {
    let jsonData = {
        stationNames: [],
        data: []
    };

    // Preenche as fontes de dados, IDs das estações e nomes das estações
    comparative_chart_obj.series.each(function (series) {
        var jname={}
        jname[series.get("name")]= sideTools_getItem(series.get("name").split("_")[1]).name;
        jsonData.stationNames.push(jname);
        //jsonData.stationNames.push(sideTools_getItem(series.get("name").split("_")[1]).name);
    });

    // Preenche os dados para cada timestamp e os valores das séries
    let dataItems = comparative_chart_obj.series.getIndex(0).dataItems;
    dataItems.forEach(function (dataItem, index) {
        // Converte a data e hora para string no formato "DD/MM/YYYY HH:MM:SS"
        let dateTimeObj = new Date(dataItem.get("valueX"));
        let dateTime = dateTimeObj.toLocaleDateString("en-GB") + " " + dateTimeObj.toLocaleTimeString("en-GB");

        // Cria um objeto para armazenar o timestamp e os valores das séries
        let rowData = { "DateTime": dateTime };

        // Adiciona os valores de cada série no timestamp
        comparative_chart_obj.series.each(function (series) {
            let value = series.dataItems[index] ? series.dataItems[index].get("valueY") : null;
            rowData[series.get("name")] = value !== null ? parseFloat(value.toFixed(2)) : null;
        });

        jsonData.data.push(rowData);
    });

    // Converte o JSON para string e baixa o arquivo
    let jsonContent = JSON.stringify(jsonData, null, 2); // null e 2 para formatação legível
    let encodedUri = "data:text/json;charset=utf-8," + encodeURIComponent(jsonContent);
    let link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "chart_data.json");
    document.body.appendChild(link); // Necessário para o Firefox
    link.click();
    document.body.removeChild(link);
}

function comparative_exportPNG() {
    let scrollbarXVisible = comparative_chart_obj.get("scrollbarX").get("visible");
    //let scrollbarYVisible = comparative_chart_obj.get("scrollbarY").get("visible");
    comparative_chart_obj.get("scrollbarX").set("visible", false);
    //comparative_chart_obj.get("scrollbarY").set("visible", false);

    let exporting = am5plugins_exporting.Exporting.new(comparative_chart_root, {
        filePrefix: "chart_data",
        formats: ["png"],
        scale: 2,
        pngOptions: {
            quality: 0.97,
            maintainPixelRatio: true,
            minWidth: 3000,
          }
    });
    exporting.download("png");
    comparative_chart_obj.get("scrollbarX").set("visible", scrollbarXVisible);
    //comparative_chart_obj.get("scrollbarY").set("visible", scrollbarYVisible);
}



// ########### PROTOTYPING
function define_chart_color(){
    comparative_chart_obj.get("colors").set("colors", [
    am5.color(0x39aaec),am5.color(0xec4d39),am5.color(0x65e239),am5.color(0xff8300),am5.color(0xdf0011),am5.color(0xf6d000), am5.color(0xe23979), am5.color(0xa87fc8),am5.color(0x31ac6e),am5.color(0x00cc8b)
]);}