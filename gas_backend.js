/**
 * GOOGLE APPS SCRIPT BACKEND V4 - GOURMET EXPRESS
 * 
 * 1. Support for Food_Data sheet (Menus)
 * 2. Add/Delete/Get Food items
 * 3. Seed 75 items (5 categories x 15 items)
 * 4. Improved Rating Handling
 */

const ORDER_SHEET = "Orders_Data";
const USER_SHEET = "Users_Data";
const FOOD_SHEET = "Food_Data";

function doGet(e) {
    return handleRequest(e.parameter);
}

function doPost(e) {
    try {
        const data = JSON.parse(e.postData.contents);
        return handleRequest(data);
    } catch (err) {
        return response({ success: false, error: "Invalid POST data" });
    }
}

function handleRequest(data) {
    try {
        const ss = SpreadsheetApp.getActiveSpreadsheet();
        const action = data.action;

        // --- FOOD MANAGEMENT ---
        if (action === "getFood") {
            let sheet = ss.getSheetByName(FOOD_SHEET);
            if (!sheet) return response([]);
            const vals = sheet.getDataRange().getValues();
            const headers = vals[0];
            return response(vals.slice(1).map(row => {
                let obj = {};
                headers.forEach((h, i) => obj[h] = row[i]);
                return obj;
            }));
        }

        if (action === "addFood") {
            let sheet = ss.getSheetByName(FOOD_SHEET) || ss.insertSheet(FOOD_SHEET);
            if (sheet.getLastRow() === 0) {
                sheet.appendRow(["id", "name", "price", "category", "image", "rating", "desc"]);
            }
            sheet.appendRow([data.id, data.name, data.price, data.category, data.image || "", 5.0, data.desc]);
            return response({ success: true, message: "Food Added" });
        }

        if (action === "deleteFood") {
            let sheet = ss.getSheetByName(FOOD_SHEET);
            const rows = sheet.getDataRange().getValues();
            for (let i = 1; i < rows.length; i++) {
                if (String(rows[i][0]) === String(data.id)) {
                    sheet.deleteRow(i + 1);
                    return response({ success: true });
                }
            }
            return response({ success: false, message: "Item not found" });
        }

        if (action === "seedFood") {
            let sheet = ss.getSheetByName(FOOD_SHEET) || ss.insertSheet(FOOD_SHEET);
            sheet.clear();
            sheet.appendRow(["id", "name", "price", "category", "image", "rating", "desc"]);

            const categories = ['Burgers', 'Pizzas', 'Drinks', 'Desserts', 'Pasta'];
            const realNames = {
                'Burgers': ['Classic Cheeseburger', 'Truffle Mushroom Burger', 'Spicy Buffalo Burger', 'Bacon Avocado Burger', 'BBQ Onion Ring Burger', 'Blue Cheese Burger', 'Teriyaki Burger', 'Californian Veggie Burger', 'Double Decker Beast', 'Jalapeno Popper Burger', 'Egg & Bacon Burger', 'Greek Lamb Burger', 'Shrimp Po\'Boy Burger', 'Pulled Pork Burger', 'Hawaiian Pineapple Burger'],
                'Pizzas': ['Margherita Supreme', 'Pepperoni Overload', 'BBQ Chicken Pizza', 'Veggie Garden Pizza', 'Meat Lover\'s Delight', 'Hawaiian Paradise', 'White Garlic Mushroom', 'Spicy Diavola', 'Buffalo Chicken Pizza', 'Four Cheese Formaggi', 'Pesto Chicken Pizza', 'Seafood Marinara', 'Taco Pizza', 'Mediterranean Veggie', 'Truffle & Rocket Pizza'],
                'Drinks': ['Classic Lemonade', 'Fresh Orange Juice', 'Iced Strawberry Tea', 'Minty Lime Mojito', 'Watermelon Cooler', 'Mango Lassi', 'Belgian Hot Chocolate', 'Caramel Macchiato', 'Blueberry Smoothie', 'Sparkling Fruit Punch', 'Peach Iced Tea', 'Cold Brew Coffee', 'Vanilla Milkshake', 'Green Tea Latte', 'Ginger Beer'],
                'Desserts': ['Chocolate Lava Cake', 'New York Cheesecake', 'Red Velvet Cupcake', 'Tiramisu Classic', 'Apple Pie with Cream', 'Fudge Brownie Delight', 'Strawberry Shortcake', 'Crème Brûlée', 'Blueberry Muffin', 'Banofee Pie', 'Macaron Assortment', 'Lemon Tart', 'Warm Cookie Dough', 'Sticky Toffee Pudding', 'Italian Gelato'],
                'Pasta': ['Spaghetti Carbonara', 'Penne Arrabbiata', 'Fettuccine Alfredo', 'Creamy Pesto Penne', 'Beef Lasagna', 'Seafood Linguine', 'Spinach & Ravioli', 'Mac n\' Cheese', 'Mushroom Risotto', 'Gnocchi Sorrentina', 'Shrimp Scampi', 'Pasta Primavera', 'Pumpkin Tortellini', 'Spaghetti Aglio e Olio', 'Bolognese Classic']
            };

            let count = 0;
            let idCount = 101;

            categories.forEach(cat => {
                const catLower = cat.toLowerCase();
                const names = realNames[cat];
                for (let i = 0; i < 15; i++) {
                    let name = names[i];
                    let img = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400';
                    if (catLower.includes('burger')) img = 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400';
                    else if (catLower.includes('pizza')) img = 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400';
                    else if (catLower.includes('drink')) img = 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=400';
                    else if (catLower.includes('dessert')) img = 'https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?w=400';
                    else if (catLower.includes('pasta')) img = 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=400';

                    sheet.appendRow([idCount++, name, 10 + i, cat, img, 5.0, "Our " + name + " is freshly prepared with signature spices and premium ingredients."]);
                    count++;
                }
            });
            return response({ success: true, count: count });
        }

        // --- RATING UPDATES ---
        if (action === "addReview") {
            // Update Order Sheet with review
            let oSheet = ss.getSheetByName(ORDER_SHEET);
            const oRows = oSheet.getDataRange().getValues();
            for (let i = 1; i < oRows.length; i++) {
                if (String(oRows[i][0]) === String(data.orderId)) {
                    oSheet.getRange(i + 1, 12).setValue(data.review); // Column L
                    oSheet.getRange(i + 1, 13).setValue(data.rating); // Column M
                    return response({ success: true });
                }
            }
        }

        if (action === "setStars") {
            let sheet = ss.getSheetByName(FOOD_SHEET);
            const rows = sheet.getDataRange().getValues();
            for (let i = 1; i < rows.length; i++) {
                if (String(rows[i][0]) === String(data.id)) {
                    sheet.getRange(i + 1, 6).setValue(data.rating); // Column F is rating
                    return response({ success: true });
                }
            }
            return response({ success: false, message: "Food item not found" });
        }

        // --- EXISTING ACTIONS (Signup, Users, Orders, Status) ---
        if (action === "signup") {
            let sheet = ss.getSheetByName(USER_SHEET) || ss.insertSheet(USER_SHEET);
            if (sheet.getLastRow() === 0) sheet.appendRow(["Email", "Password", "Name", "Mobile", "Address", "Role"]);
            const existing = sheet.getDataRange().getValues().find(r => r[0] === data.email);
            if (existing) return response({ success: false, message: "User already exists" });
            sheet.appendRow([data.email, data.password, data.name, data.mobile || "", data.address || "", data.role || "user"]);
            return response({ success: true });
        }

        if (action === "getUsers") {
            let sheet = ss.getSheetByName(USER_SHEET);
            if (!sheet) return response([]);
            const vals = sheet.getDataRange().getValues();
            const headers = vals[0];
            return response(vals.slice(1).filter(r => r[0]).map(row => {
                let obj = {};
                headers.forEach((h, i) => obj[h.toLowerCase()] = row[i]);
                return obj;
            }));
        }

        if (action === "addOrder") {
            let sheet = ss.getSheetByName(ORDER_SHEET) || ss.insertSheet(ORDER_SHEET);
            if (sheet.getLastRow() === 0) sheet.appendRow(["Order ID", "User Name", "Email", "Mobile", "Address", "Products", "Qty", "Price", "Total Amount", "Status", "Date", "Review", "Rating"]);
            sheet.appendRow([data.orderId, data.userName, data.email, data.mobile, data.address, data.products, data.qty, data.price, data.total, data.status, data.date, "", ""]);
            return response({ success: true });
        }

        if (action === "getOrders") {
            const sheet = ss.getSheetByName(ORDER_SHEET);
            if (!sheet) return response([]);
            const vals = sheet.getDataRange().getValues();
            const headers = vals[0];
            return response(vals.slice(1).map(row => {
                let obj = {};
                headers.forEach((h, i) => obj[h] = row[i]);
                return obj;
            }));
        }

        if (action === "updateStatus") {
            let sheet = ss.getSheetByName(ORDER_SHEET);
            const rows = sheet.getDataRange().getValues();
            for (let i = 1; i < rows.length; i++) {
                if (rows[i][0] === data.orderId) {
                    sheet.getRange(i + 1, 10).setValue(data.status);
                    if (data.status === "DISPATCHED") MailApp.sendEmail(data.email, "Order Dispatched 🚚", "Order " + data.orderId + " is on the way!");
                    if (data.status === "ARRIVED") MailApp.sendEmail(data.email, "Order Arrived 🎉", "Order " + data.orderId + " has arrived!");
                    return response({ success: true });
                }
            }
        }

        return response({ success: false, error: "Unknown action" });
    } catch (err) {
        return response({ success: false, error: err.message });
    }
}

function response(content) {
    return ContentService.createTextOutput(JSON.stringify(content)).setMimeType(ContentService.MimeType.JSON);
}
