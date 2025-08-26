// Função para criar o menu lateral
function createSidebar() {
    return {
        view: "sidebar", 
        css: "sidebar-custom",
        data: [
            { 
                id: "Analise", 
                icon: "mdi mdi-chart-line", 
                value: "Análise",  
                data: [
                    { id: "menu_comparative", value: "Comparative" },
                    //{ id: "menu_overlap", value: "Overlap" }
                ]
            },
            //{ id: "settings", value: "Configurações", icon: "mdi mdi-cog" },
            //{ id: "tools", value: "Ferramentas", icon: "mdi mdi-tools" }
        ],
        width: 200,
        collapsed: false,
        id: "menuSidebar",
        on: {
            onItemClick: function(id) {
                //webix.message("Clicou em: " + this.getItem(id).value);
                var atualView = $$("content").$view.childNodes[0].getAttribute("view_id");
                switch (id) {
                    case "menu_comparative":
                        $$("content").removeView(atualView);$$("content").addView(createComparativePage())
                        break;
                    case "menu_overlap":
                        $$("content").removeView(atualView);$$("content").addView(createOverlapPage())
                        break;
                }
            },
        },
    };
}