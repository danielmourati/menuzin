import fs from "node:fs";
import path from "node:path";

const PASTEL_BASE_PROMPT =
  "High-resolution 1:1 square photorealistic Brazilian food photograph for a delivery menu. " +
  "ONE single Brazilian deep-fried pastel (pastel brasileiro frito), cut cleanly in half, with one half resting slightly on top of the other to display the interior filling toward the camera. " +
  "Thin, crispy golden-light to amber fried pastry dough covered in small characteristic frying bubbles and blisters, with sealed slightly irregular crimped edges. " +
  "Served on a shallow plain white/off-white ceramic plate. Close-up macro shot at a slightly elevated angle (~30 degrees), centered inside the square frame. " +
  "Shallow depth of field with razor-sharp focus on the cut cross-section and blistered dough. " +
  "Soft natural diffused daylight highlighting subtle glistening oil sheen and crispy dough texture. Very softly blurred neutral light-gray bokeh background. " +
  "NO second pastel, NO extra halves, NO hands, NO cutlery, NO text, NO logos, NO watermark, NO artificial look. Filling: ";

const PASTEL_VENTO_PROMPT =
  "High-resolution 1:1 square photorealistic Brazilian food photograph for a delivery menu. " +
  "ONE single Brazilian deep-fried 'Pastel Vento' (puffed hollow fried pastel), served WHOLE (uncut) and inflated with air like a golden crispy pillow. " +
  "Thin, crispy golden-light to amber fried pastry dough covered in characteristic frying bubbles and blisters, with sealed slightly irregular crimped edges. " +
  "Served on a shallow plain white/off-white ceramic plate. Close-up shot at a slightly elevated angle (~30 degrees), centered inside the square frame. " +
  "Shallow depth of field with razor-sharp focus on the blistered golden crust. " +
  "Soft natural diffused daylight highlighting subtle glistening oil sheen and airy crispy dough. Very softly blurred neutral light-gray bokeh background. " +
  "NO filling showing, NO second pastel, NO hands, NO cutlery, NO text, NO logos, NO watermark, NO artificial look.";

const slugify = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, "e")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const pasteis = [
  // Pastéis Simples (12)
  { categoria: "Pastéis Simples", description: "", id: "c25bbb8b-377b-4b82-b8f6-ddb4509f61d1", name: "Pastel Calabresa" },
  { categoria: "Pastéis Simples", description: "", id: "7caf2559-2644-4ddd-8b8e-94e535dafd4a", name: "Pastel Carne Moída" },
  { categoria: "Pastéis Simples", description: "", id: "5ac4d4fa-f6ed-43b9-8957-bd964c158cf4", name: "Pastel Catupiry" },
  { categoria: "Pastéis Simples", description: "", id: "7455d8ac-867a-4034-81ba-cc7fe4832879", name: "Pastel Cheddar" },
  { categoria: "Pastéis Simples", description: "", id: "1971880f-576f-4796-b4c7-acce02c2ddad", name: "Pastel Frango" },
  { categoria: "Pastéis Simples", description: "", id: "68baed3a-aa38-4df7-ad2e-a5c8d912d2c7", name: "Pastel Ovo" },
  { categoria: "Pastéis Simples", description: "", id: "f25007fd-3197-4742-ad1a-ecf4dc46767f", name: "Pastel Pernil" },
  { categoria: "Pastéis Simples", description: "", id: "1ace70a0-b051-4af2-9e6b-b9e506523f5e", name: "Pastel Presunto" },
  { categoria: "Pastéis Simples", description: "", id: "523ea381-3111-4ceb-b35a-3e432ec225cd", name: "Pastel Queijo Coalho" },
  { categoria: "Pastéis Simples", description: "", id: "67a2275b-cd41-40b1-9e0d-a9881618c033", name: "Pastel Salsicha" },
  { categoria: "Pastéis Simples", description: "", id: "3d1c17c5-556f-4cf5-9735-f09fc8d74556", name: "Pastel Vento" },
  { categoria: "Pastéis Simples", description: "", id: "08565fb3-1175-4236-ba89-f3f2de5f3852", name: "Pastel Vento Completo" },
  // Pastéis Simples (Monte o seu) (3)
  { categoria: "Pastéis Simples (Monte o seu)", description: "", id: "89228872-f5a4-45d2-9812-fbf2365a03f3", name: "Pastel 2 Sabores" },
  { categoria: "Pastéis Simples (Monte o seu)", description: "", id: "0f7ff6b4-b9c8-4be4-a9ee-6d93798106bc", name: "Pastel 3 Sabores" },
  { categoria: "Pastéis Simples (Monte o seu)", description: "", id: "e51d4030-b5c6-4ec8-97b3-3dadf66a31ae", name: "Pastel 4 Sabores" },
  // Pastéis Premium (7)
  { categoria: "Pastéis Premium", description: "", id: "5f332577-a6ee-4f8e-bea1-1a068a4d819b", name: "Pastel Bacon" },
  { categoria: "Pastéis Premium", description: "", id: "45b8b504-49af-4b70-8bf7-e108bf743242", name: "Pastel Carne de Sol (Carne Seca)" },
  { categoria: "Pastéis Premium", description: "", id: "3ee15e92-3667-4ee8-a71d-99178c579fb2", name: "Pastel Costela Bovina" },
  { categoria: "Pastéis Premium", description: "", id: "e7802833-f8e8-41e3-82f1-10daf06de0fd", name: "Pastel Cream Cheese (Requeijão)" },
  { categoria: "Pastéis Premium", description: "", id: "1cef49b0-be4f-4191-8832-785fd16c16a5", name: "Pastel Filé de Carne" },
  { categoria: "Pastéis Premium", description: "", id: "f19df195-2efc-4f9b-abf2-56b0c1c1b1f2", name: "Pastel Filé de Frango" },
  { categoria: "Pastéis Premium", description: "", id: "7623ea88-3ea6-4215-81dc-4a58bf97aa5f", name: "Pastel Queijo Mussarela" },
  // Pastéis Premium (Monte o seu) (3)
  { categoria: "Pastéis Premium (Monte o seu)", description: "", id: "7084a8e2-3a5d-40d4-8b0e-9c38e17dce40", name: "Pastel 2 Sabores" },
  { categoria: "Pastéis Premium (Monte o seu)", description: "", id: "eb4559f7-be85-4832-b0bd-2fd50533903f", name: "Pastel 3 Sabores" },
  { categoria: "Pastéis Premium (Monte o seu)", description: "", id: "e329f902-54db-498a-a90f-352bd96a3419", name: "Pastel 4 Sabores" },
  // Pastéis Premium (2 Sabores) (17)
  { categoria: "Pastéis Premium (2 Sabores)", description: "Carne e ovo c/ orégano, milho e tomate", id: "e6e1ddb2-89fb-4eae-b4d6-600e421fcc21", name: "Pastel Atração fatal" },
  { categoria: "Pastéis Premium (2 Sabores)", description: "Carne de sol e queijo coalho c/ milho, ervilha e tomate", id: "c9105ffc-8a15-45cb-b75c-9374fe5e9606", name: "Pastel Baiano" },
  { categoria: "Pastéis Premium (2 Sabores)", description: "Costela bovina e queijo mussarela c/ milho, orégano, pimenta calabresa e cheiro verde", id: "39c2ff61-9bcf-4994-893f-79be8a5a1f3a", name: "Pastel Costela Caipira" },
  { categoria: "Pastéis Premium (2 Sabores)", description: "Camarão e queijo mussarela c/ milho, tomate, cenoura, orégano e cheiro verde", id: "58ec0441-0e74-493b-b17e-c6b398e84728", name: "Pastel Delícia de Camarão" },
  { categoria: "Pastéis Premium (2 Sabores)", description: "Filé de carne e queijo coalho c/ milho, molho e barbecue e cheiro verde", id: "6854b206-f2b7-497a-8e52-ee69107d1533", name: "Pastel Executivo" },
  { categoria: "Pastéis Premium (2 Sabores)", description: "Filé de carne e calabresa", id: "688e7280-c517-464c-adab-f1aa0e8ccdce", name: "Pastel Filé de carne II" },
  { categoria: "Pastéis Premium (2 Sabores)", description: "Costela bovina e bacon", id: "9686a359-5b91-497f-a990-9ba6dc2b7343", name: "Pastel Filé de Costela" },
  { categoria: "Pastéis Premium (2 Sabores)", description: "Filé de frango e catupiry c/ milho, ervilha e tomate", id: "0e5e62b0-7725-4946-8521-b14141b81fe4", name: "Pastel Filé de frango II" },
  { categoria: "Pastéis Premium (2 Sabores)", description: "Frango & Catupiry c/ milho e ervilha", id: "e3dff673-c0d9-4536-8118-39f6a5e0711f", name: "Pastel Grega" },
  { categoria: "Pastéis Premium (2 Sabores)", description: "Carne de sol e catupiry c/ milho e ervilha", id: "c289844b-7571-47aa-9d98-475aa0fb2bf6", name: "Pastel Havaiano" },
  { categoria: "Pastéis Premium (2 Sabores)", description: "Bacon e catupiry c/ pimenta calabresa e orégano", id: "dce620dc-bec9-40f7-8914-75c648b2c877", name: "Pastel Napolitano" },
  { categoria: "Pastéis Premium (2 Sabores)", description: "Carne e queijo coalho c/ pimenta calabresa e orégano", id: "39cbe2df-6530-40bd-a4e9-756b8e40926b", name: "Pastel Paraíso" },
  { categoria: "Pastéis Premium (2 Sabores)", description: "Presunto e queijo coalho c/ tomate, ervilha e orégano", id: "796ee56d-6e97-4804-a804-1547230b2133", name: "Pastel Pizza" },
  { categoria: "Pastéis Premium (2 Sabores)", description: "Pernil e queijo coalho c/ orégano e milho", id: "88295fb4-33b2-41cb-a3ed-8506878daeda", name: "Pastel Primavera" },
  { categoria: "Pastéis Premium (2 Sabores)", description: "Queijo coalho e frango c/ milho e tomate", id: "c13227f8-4dc6-4e09-8990-d6a8c1ddc3ad", name: "Pastel Saboroso" },
  { categoria: "Pastéis Premium (2 Sabores)", description: "Catupiry e queijo coalho c/ milho, tomate e cenoura", id: "1c2f5dc0-8d6f-4877-9a14-4b34fb4d7719", name: "Pastel Vegetariano I" },
  { categoria: "Pastéis Premium (2 Sabores)", description: "Queijo coalho e ovo c/ orégano e milho", id: "cd3dcf84-4c51-4564-9658-36f39d3ba259", name: "Pastel Vegetariano II" },
  // Pastéis Premium (3 Sabores) (20)
  { categoria: "Pastéis Premium (3 Sabores)", description: "Bacon, carne e queijo coalho", id: "645645f6-dd68-49cf-9ce3-220a97423d21", name: "Pastel Açoriano" },
  { categoria: "Pastéis Premium (3 Sabores)", description: "Filé de frango, queijo coalho e creme de leite", id: "3eea8a41-31e5-45fa-93a8-b81b73fd00c2", name: "Pastel Caipira" },
  { categoria: "Pastéis Premium (3 Sabores)", description: "Calabresa, carne de sol e queijo coalho", id: "8f59e04a-861b-4e68-b317-375b703160c6", name: "Pastel Calabresa Mineira" },
  { categoria: "Pastéis Premium (3 Sabores)", description: "Pernil, calabresa e queijo coalho", id: "77f5971b-c5f6-4949-8302-32cc3b9bfca5", name: "Pastel Cearense" },
  { categoria: "Pastéis Premium (3 Sabores)", description: "Queijo coalho, presunto e bacon", id: "f4f83fac-a577-4818-aa78-48f22950f3fe", name: "Pastel Delícia Crocante" },
  { categoria: "Pastéis Premium (3 Sabores)", description: "Carne, presunto, cheddar", id: "2d20c4af-540f-4dca-8907-2e68ecbbaf44", name: "Pastel Divino" },
  { categoria: "Pastéis Premium (3 Sabores)", description: "Frango, catupiry e salsicha", id: "ab383b8b-ea60-4e5b-b0b9-279c2126c80c", name: "Pastel Frango Magnífico" },
  { categoria: "Pastéis Premium (3 Sabores)", description: "Frango, queijo coalho e creme de leite", id: "eb8b0ea4-dcb5-46f9-9870-b04a451ec1cf", name: "Pastel Fricassê" },
  { categoria: "Pastéis Premium (3 Sabores)", description: "Frango, ovo e queijo coalho", id: "9333041d-fc0a-482d-9e59-7135fdbca7aa", name: "Pastel Glória" },
  { categoria: "Pastéis Premium (3 Sabores)", description: "Frango, carne e salsicha", id: "f5245def-d2d8-455f-a8d2-1bfe1e9ba0f6", name: "Pastel Imperador" },
  { categoria: "Pastéis Premium (3 Sabores)", description: "Filé de carne, queijo coalho e catupiry", id: "4b4228fb-f5e3-4ea9-b699-c5f248ca2a2f", name: "Pastel Marguerita" },
  { categoria: "Pastéis Premium (3 Sabores)", description: "Frango, presunto e catupiry", id: "750e9040-e8c1-4319-8a28-6184b9b3146d", name: "Pastel Marroquino" },
  { categoria: "Pastéis Premium (3 Sabores)", description: "Carne, cheddar e carne de sol", id: "a759f1fe-95b6-41d9-9623-5563fa79509f", name: "Pastel Nordestino" },
  { categoria: "Pastéis Premium (3 Sabores)", description: "Carne, queijo coalho e salsicha", id: "5eae0520-0408-44bf-b178-197ac0ae6a51", name: "Pastel Paulista" },
  { categoria: "Pastéis Premium (3 Sabores)", description: "Carne, cheddar e bacon", id: "046b90e0-5fef-4281-9a9e-c0f6492a3bcc", name: "Pastel Supremo" },
  { categoria: "Pastéis Premium (3 Sabores)", description: "Camarão, queijo mussarela e bacon", id: "42276fec-923d-40db-a55c-3f89f50eed2a", name: "Pastel Tentação dos Mares" },
  { categoria: "Pastéis Premium (3 Sabores)", description: "Cheddar, catupiry e queijo coalho", id: "e5ea9ed0-e4e7-407a-b8c2-bb79b0849dcf", name: "Pastel Três Queijos" },
  { categoria: "Pastéis Premium (3 Sabores)", description: "Cheddar, calabresa e queijo coalho", id: "e2eb1976-fe62-4e8c-a604-37c66b480d6b", name: "Pastel Tropical" },
  { categoria: "Pastéis Premium (3 Sabores)", description: "Presunto, queijo coalho e ovo", id: "41eb8f98-1595-4a7e-a181-523c5be7f814", name: "Pastel Tudo ou Nada" },
  { categoria: "Pastéis Premium (3 Sabores)", description: "Filé de carne, queijo coalho e creme de leite", id: "a2027762-8d0b-46ff-885f-e2a9765481c5", name: "Pastel X-Havano" },
  // Pastéis Premium (4 Sabores) (16)
  { categoria: "Pastéis Premium (4 Sabores)", description: "Calabresa, frango, queijo coalho e pernil", id: "eda79d52-f3a7-414d-8b0c-1bb2d1e7ce27", name: "Pastel À Portuguesa" },
  { categoria: "Pastéis Premium (4 Sabores)", description: "Pernil, carne de sol, queijo coalho e frango", id: "be24dd89-3f42-480e-8ff4-82cfac7d8117", name: "Pastel Americano" },
  { categoria: "Pastéis Premium (4 Sabores)", description: "Carne, Carne, ovo, bacon e catupiry", id: "7fd82931-8d39-44d1-92e2-436849e12b31", name: "Pastel Batalha" },
  { categoria: "Pastéis Premium (4 Sabores)", description: "Carne de sol, queijo coalho, frango e catupiry", id: "3be77aed-744a-4d87-ac5f-d2ea4a97d72f", name: "Pastel Big Fome I" },
  { categoria: "Pastéis Premium (4 Sabores)", description: "Bacon, queijo coalho, pernil e cheddar", id: "e2641bca-d7f3-4d27-8a3e-e34309010cd9", name: "Pastel Big Fome II" },
  { categoria: "Pastéis Premium (4 Sabores)", description: "Cheddar, carne, pernil e queijo coalho", id: "a85a2bc6-9f3d-4d4c-a1a9-46fc85520601", name: "Pastel Bolonhesa" },
  { categoria: "Pastéis Premium (4 Sabores)", description: "Filé de frango, queijo coalho, ovo e bacon", id: "acb8cd49-52ac-48c3-9645-91f3d4a1ae69", name: "Pastel Carbonara" },
  { categoria: "Pastéis Premium (4 Sabores)", description: "Costela bovina, queijo coalho, bacon e filé de carne", id: "bd2adfe9-5205-4ea6-b20a-10da28a2eb66", name: "Pastel Costela Magnífica" },
  { categoria: "Pastéis Premium (4 Sabores)", description: "Carne de sol, catupiry, presunto e salsicha", id: "17ada9ac-b474-43cd-8706-de390eccd857", name: "Pastel É Bão" },
  { categoria: "Pastéis Premium (4 Sabores)", description: "Queijo coalho, frango, cheddar e carne de sol", id: "92cc53a8-3367-4e08-867e-c01f5ad34ffa", name: "Pastel Fominha" },
  { categoria: "Pastéis Premium (4 Sabores)", description: "Calabresa, pernil, queijo coalho e salsicha", id: "bbee2225-0a25-4593-8ebe-8ff62f931b86", name: "Pastel Girassol" },
  { categoria: "Pastéis Premium (4 Sabores)", description: "Filé de frango, queijo coalho, calabresa e bacon", id: "eba2767c-8e8c-4e0e-989c-acabb9a28faa", name: "Pastel Jardineira" },
  { categoria: "Pastéis Premium (4 Sabores)", description: "Pernil, cheddar, catupiry e presunto", id: "7163bb91-2f84-4ec4-a5d0-577ce526dafb", name: "Pastel Mafioso" },
  { categoria: "Pastéis Premium (4 Sabores)", description: "Frango, bacon, queijo coalho e catupiry", id: "4399e6e6-84d3-40d4-9938-dfb2af8d155f", name: "Pastel Mineiro" },
  { categoria: "Pastéis Premium (4 Sabores)", description: "Filé de carne, queijo coalho, ovo e calabresa", id: "36dfdf64-b8a7-434c-b8aa-12686e4dd67e", name: "Pastel Portuga Filé" },
  { categoria: "Pastéis Premium (4 Sabores)", description: "Cheddar, ovo, queijo coalho e frango", id: "0fc6aad8-e9a0-429d-8778-06caaabfde4b", name: "Pastel Sertanejo" },
  // Pastéis Turísticos (2 Sabores) (7)
  { categoria: "Pastéis Turísticos (2 Sabores)", description: "Camarão e queijo coalho c/ milho, cheiro verde e orégano", id: "867e7583-6d3a-41a5-b468-2e556e0d3c3e", name: "Pastel Atalaia" },
  { categoria: "Pastéis Turísticos (2 Sabores)", description: "Caranguejo e bacon c/ milho, tomate, orégano e molho barbecue", id: "952662cb-42f3-4257-b583-7abf13414c76", name: "Pastel Barrinha" },
  { categoria: "Pastéis Turísticos (2 Sabores)", description: "Camarão e caranguejo c/ milho, pimenta calabresa, tomate, orégano e cenoura", id: "778835f7-43cd-4544-9aae-d2dad06b4ca8", name: "Pastel Cumbuco" },
  { categoria: "Pastéis Turísticos (2 Sabores)", description: "Caranguejo e queijo coalho c/ ervilha, tomate, orégano, cenoura e molho barbecue", id: "87666518-6339-42a0-88f4-dbec150d0431", name: "Pastel Itaqui" },
  { categoria: "Pastéis Turísticos (2 Sabores)", description: "Caranguejo e cheddar c/ cebola, tomate, orégano e cenoura", id: "7f2f2bc7-0442-484c-a4a4-f4d4941ae0b1", name: "Pastel Macapá" },
  { categoria: "Pastéis Turísticos (2 Sabores)", description: "Camarão e cream cheese c/ milho, tomate, orégano e cenoura", id: "810e8c99-63b2-4129-aa3c-fd005df4bb94", name: "Pastel Maceió" },
  { categoria: "Pastéis Turísticos (2 Sabores)", description: "Camarão e bacon c/ milho, tomate, orégano, cebola e molho barbecue", id: "70a038ea-619d-489d-8291-b1fa553b7490", name: "Pastel Tutóia" },
  // Pastéis Turísticos (3 Sabores) (4)
  { categoria: "Pastéis Turísticos (3 Sabores)", description: "Camarão, cream cheese e bacon c/ cheiro verde, orégano, cebola, ervilha e molho barbecue", id: "f9ed8d14-87d0-4513-a4be-0326ff03d40f", name: "Pastel Coqueiro" },
  { categoria: "Pastéis Turísticos (3 Sabores)", description: "Caranguejo, bacon e queijo coalho c/ orégano, tomate, cebola e molho barbecue", id: "83cc71c7-a86e-499f-9399-112f5d9e234a", name: "Pastel Ipanema" },
  { categoria: "Pastéis Turísticos (3 Sabores)", description: "Camarão, caranguejo e queijo coalho c/ orégano, cebola e molho barbecue", id: "1b961bef-6a28-4d3a-88a1-185e8b282f0b", name: "Pastel Jericoacoara" },
  { categoria: "Pastéis Turísticos (3 Sabores)", description: "Camarão, calabresa e queijo coalho c/ tomate, orégano, cebola e molho barbecue", id: "d9fffd43-9032-468a-acc3-f4837cd3511e", name: "Pastel Pedra do Sal" },
  // Pastéis Turísticos (4 Sabores) (4)
  { categoria: "Pastéis Turísticos (4 Sabores)", description: "Caranguejo, camarão, calabresa e queijo coalho c/ molho barbecue, ervilha, tomate, orégano e cenoura", id: "81bfdae7-1264-4f56-83cc-e92e2d5a46eb", name: "Pastel Canárias" },
  { categoria: "Pastéis Turísticos (4 Sabores)", description: "Caranguejo, salsicha, cream cheese e queijo coalho c/ milho, tomate, orégano e molho barbecue", id: "6e8eca3f-d714-4dc3-95c6-48669f9f8c22", name: "Pastel Delta do Parnaíba" },
  { categoria: "Pastéis Turísticos (4 Sabores)", description: "Camarão, bacon, ovo e queijo coalho c/ milho, tomate, orégano e molho barbecue", id: "ff07e3ae-ebdf-4e15-a32b-bba69d1ec65a", name: "Pastel Lagoa do Portinho" },
  { categoria: "Pastéis Turísticos (4 Sabores)", description: "Camarão, bacon, presunto e cheddar c/ milho, tomate, orégano, cebola e molho barbecue", id: "5fed4e61-8ec3-4ff0-b767-67f31953f470", name: "Pastel Luís Correia" },
  // Pastéis Frutos do Mar (2)
  { categoria: "Pastéis Frutos do Mar", description: "", id: "9ac505fd-a8e0-46d9-a2b9-dd44ae507e27", name: "Pastel Caranguejo" },
  { categoria: "Pastéis Frutos do Mar", description: "", id: "8aeb12f3-cbf0-4230-9521-4b35606cc07e", name: "Pastel Filé de Camarão" },
  // Pastéis Frutos do Mar (Monte o seu) (3)
  { categoria: "Pastéis Frutos do Mar (Monte o seu)", description: "", id: "0d8cd23c-2a75-4ea4-8ce4-4865af6c510c", name: "Pastel 2 Sabores" },
  { categoria: "Pastéis Frutos do Mar (Monte o seu)", description: "", id: "4cf89b5d-be82-474d-b475-544443bc98d5", name: "Pastel 3 Sabores" },
  { categoria: "Pastéis Frutos do Mar (Monte o seu)", description: "", id: "8c3c20f9-94f4-4949-9a97-1b7b606aa808", name: "Pastel 4 Sabores" },
  // Pastéis Doces (5)
  { categoria: "Pastéis Doces", description: "", id: "945654ab-2b5c-458c-9772-9457e4de86d8", name: "Pastel Banana" },
  { categoria: "Pastéis Doces", description: "", id: "6dbb658c-95e6-47cd-b84c-f1adc5f199fa", name: "Pastel Chocolate Preto" },
  { categoria: "Pastéis Doces", description: "", id: "8dfa44a0-ad1a-4906-a67a-811f2e28f1e7", name: "Pastel Doce de Leite" },
  { categoria: "Pastéis Doces", description: "", id: "6fbe8184-0787-47ec-918d-335f8ba53a1b", name: "Pastel Goiabada" },
  { categoria: "Pastéis Doces", description: "", id: "1005845d-66bb-4593-b57f-713995cf343f", name: "Pastel M&Ms" },
  // Pastéis Doces (2 Sabores) (8)
  { categoria: "Pastéis Doces (2 Sabores)", description: "Banana e Carne de Sol", id: "c2cd9fd4-c8a0-4ef5-875e-cbed24632c6e", name: "Pastel Banana Especial" },
  { categoria: "Pastéis Doces (2 Sabores)", description: "M&M's e Banana", id: "f6f1b819-a040-4857-b048-70a81cf15504", name: "Pastel Banana Maluca" },
  { categoria: "Pastéis Doces (2 Sabores)", description: "Chocolate e doce de leite", id: "b25ba1d5-f25c-40e2-a31d-bef542e3e295", name: "Pastel Chocolate Doçura" },
  { categoria: "Pastéis Doces (2 Sabores)", description: "Chocolate e M&M's", id: "f538c48c-3466-4693-a3ed-7fe8b25699b9", name: "Pastel Crocante" },
  { categoria: "Pastéis Doces (2 Sabores)", description: "Doce de leite e queijo coalho", id: "f8d6e1a9-43ab-4aa3-9013-11623b3b0159", name: "Pastel Desejo" },
  { categoria: "Pastéis Doces (2 Sabores)", description: "Chocolate e frango", id: "e87845db-3641-4996-b94e-c1a31d250bad", name: "Pastel Mesclado" },
  { categoria: "Pastéis Doces (2 Sabores)", description: "Chocolate e carne de sol", id: "ef8c1fe0-01dc-41b9-a0a6-1c9283443056", name: "Pastel Misericórdia de Carne de Sol" },
  { categoria: "Pastéis Doces (2 Sabores)", description: "Queijo coalho e goiabada", id: "60fddfe1-b88a-4362-b1ea-fa202b7eeaf7", name: "Pastel Romeu e Julieta" },
  // Pastéis Doces (3 Sabores) (6)
  { categoria: "Pastéis Doces (3 Sabores)", description: "Banana, doce de leite e M&M's", id: "7ab533c2-1b27-482c-b452-d4488c09b984", name: "Pastel Banana Imperial" },
  { categoria: "Pastéis Doces (3 Sabores)", description: "Banana, chocolate e goiabada", id: "0b553c37-f93d-4d4d-82fa-2d382b740154", name: "Pastel Banana Marguerita" },
  { categoria: "Pastéis Doces (3 Sabores)", description: "Banana, chocolate e Leite Ninho", id: "c9c4ec0a-ef64-47fc-a768-c68560bee917", name: "Pastel Banana Ninho" },
  { categoria: "Pastéis Doces (3 Sabores)", description: "Banana, Chocolate e M&M's", id: "2b390a7a-6ce8-4498-946d-c364e50a0e5e", name: "Pastel Banana Pop" },
  { categoria: "Pastéis Doces (3 Sabores)", description: "Banana, queijo coalho e doce de leite com canela", id: "4785d1e5-1e25-4d92-8bd5-ba2aa2338964", name: "Pastel Banoffe" },
  { categoria: "Pastéis Doces (3 Sabores)", description: "Carne de sol, banana e queijo coalho", id: "ff456e8f-49ee-4d88-9e5f-af2c760c804d", name: "Pastel Carne Seca Maluca" },
  // Pastéis de Costela (2)
  { categoria: "Pastéis de Costela", description: "Costela bovina, calabresa e ovo", id: "6f257a0a-1fa0-4919-bd86-6c53cf1837e3", name: "Pastel Costela da Roça" },
  { categoria: "Pastéis de Costela", description: "Costela bovina, presunto e queijo mussarela", id: "9a83017d-9c92-4fcf-82aa-3b38127f95e9", name: "Pastel Costela Tropical" },
  // Pastéis Especiais (1)
  { categoria: "Pastéis Especiais", description: "Calabresa, carne de sol, frango, presunto, queijo coalho, salsicha, milho, ervilha, tomate e orégano", id: "49de714a-ca57-42c0-b253-5df986d744c4", name: "Pastel À moda do Chef" },
];

const usedAssets = new Map();
const manifest = pasteis.map((p) => {
  const isMonteOSeu = p.categoria.includes("(Monte o seu)");
  const isSeafoodMonte = p.categoria === "Pastéis Frutos do Mar (Monte o seu)";
  const isVento = p.name === "Pastel Vento";
  const isVentoCompleto = p.name === "Pastel Vento Completo";

  let baseSlug = slugify(`${p.name}`);
  if (isMonteOSeu) {
    baseSlug = slugify(`${p.categoria}-${p.name}`);
  }
  let assetName = `pastelaojunin-pastel-${baseSlug}.jpg`;
  if (usedAssets.has(assetName)) {
    assetName = `pastelaojunin-pastel-${slugify(`${p.categoria}-${p.name}`)}.jpg`;
  }
  usedAssets.set(assetName, p.id);

  let filling;
  let prompt;
  let needs_review = false;
  if (isVento) {
    filling = "vazio (pastel vento inteiro, sem recheio)";
    prompt = PASTEL_VENTO_PROMPT;
  } else if (isVentoCompleto) {
    filling = "pastel vento com acompanhamentos/temperos (confirmar ingredientes exatos)";
    prompt = PASTEL_BASE_PROMPT + "crispy airy hollow golden fried pastel with light melted cheese and chopped herbs/oregano inside (confirm exact filling before publishing).";
    needs_review = true;
  } else if (isSeafoodMonte) {
    filling = "recheio misto de frutos do mar (camarão, caranguejo, queijo coalho/mussarela derretido, milho, tomate, cheiro-verde)";
    prompt = PASTEL_BASE_PROMPT + "abundant mixed Brazilian seafood filling with cooked pink shrimp, seasoned crab meat, melted mozzarella/coalho cheese, sweet corn, diced tomato, and fresh green herbs.";
  } else if (isMonteOSeu) {
    filling = "recheio misto variado (frango desfiado, presunto, queijo derretido, milho, ervas, azeitona)";
    prompt = PASTEL_BASE_PROMPT + "abundant mixed savory Brazilian filling with shredded seasoned chicken, diced ham, melted mozzarella cheese, sweet corn kernels, chopped green herbs, and a slice of green olive.";
  } else if (p.description && p.description.trim().length > 0) {
    const cleanDesc = p.description.trim().replace(/\bCarne,\s*Carne,\b/i, "Carne,");
    filling = cleanDesc;
    prompt = PASTEL_BASE_PROMPT + `generous juicy filling of ${cleanDesc}.`;
  } else {
    const singleFlavor = p.name.replace(/^Pastel\s+/i, "").trim();
    filling = singleFlavor;
    prompt = PASTEL_BASE_PROMPT + `generous juicy single-flavor filling of ${singleFlavor}.`;
  }

  return {
    id: p.id,
    categoria: p.categoria,
    name: p.name,
    description: p.description,
    asset_name: assetName,
    filling,
    needs_review,
    prompt,
  };
});

const outDir = path.resolve("scratch");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, "pastelaojunin-pasteis-manifest.json"),
  JSON.stringify(manifest, null, 2),
  "utf8",
);

// Gera template SQL para atualizar todos os 120 pastéis após upload no armazenamento
const valuesLines = manifest
  .map((m) => `    ('${m.id}'::uuid, 'BASE_URL/${m.asset_name}') -- ${m.categoria} | ${m.name}`)
  .join(",\n");
const sql = `-- Substitua BASE_URL pela URL pública da pasta onde subiu as fotos dos pastéis (ex.: https://<projeto>.supabase.co/storage/v1/object/public/tenant-assets/cffadc30-599a-40ed-ae42-815bc09ebcfd)
UPDATE public.products AS p
SET image_url = v.new_url
FROM (
  VALUES
${valuesLines}
) AS v(id, new_url),
public.tenants AS t
WHERE p.id = v.id
  AND p.tenant_id = t.id
  AND t.slug = 'pastelaojunin';

-- Conferência (deve retornar 120)
SELECT COUNT(*) AS pasteis_atualizados
FROM public.products p
JOIN public.tenants t ON t.id = p.tenant_id
WHERE t.slug = 'pastelaojunin'
  AND p.image_url LIKE 'BASE_URL/pastelaojunin-pastel-%';
`;
fs.writeFileSync(path.join(outDir, "pastelaojunin-pasteis-update.sql"), sql, "utf8");

console.log(`Manifest gerado com ${manifest.length} pastéis e ${usedAssets.size} asset_names únicos.`);
console.log("Itens que precisam de revisão de ingredientes:", manifest.filter((m) => m.needs_review).map((m) => m.name));
