async function fetchWithRetry(url, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url)
      if (response.ok) return response;
      throw new Error( `Status: ${response.status}`)
    } catch (err) {
      await new Promise(r => setTimeout(r, 1000))
    }
  }
  throw new Error(`Failed to fetch ${url} after ${retries} attempts.`)
}


function getShellShocker() {
  return fetchWithRetry("https://cors-anywhere.com/https://www.newegg.com/api/Common/TomorrowShellShocker")
    .then(response => response.json())
    .then(response => {
      console.log(response.TodayItems)
      let filteredData = []
      for (let item in response.TodayItems) {
        filteredData.push({})
        if (response.TodayItems[item].ItemBase) {
          filteredData[item].Title = response.TodayItems[item].ItemBase.Description.Title
          filteredData[item].Image = `https://c1.neweggimages.com/productimage/nb300/${response.TodayItems[item].ItemBase.Image.Normal.ImageName}`
          filteredData[item].DiscountedPrice = response.TodayItems[item].ItemBase.FinalPrice
          filteredData[item].OriginalPrice = response.TodayItems[item].ItemBase.UnitCost
          const rawId = response.TodayItems[item].ItemBase.Item
          const cleanId = rawId.replace(/-/g, '')
          filteredData[item].Link = `https://newegg.com/p/N82E168${cleanId}`
          if (response.TodayItems[item].ItemBase.Category) {
            filteredData[item].Category = response.TodayItems[item].ItemBase.Category.RealCategoryName
          }
        }
      }
      return filteredData
    })
}

async function fetchPage(url, category, pages) {
  let filteredData = []
  let promises = []

  for (let i = 1; i < pages + 1; i++) {
    let p = fetchWithRetry(`https://cors-anywhere.com/${url}&page=${i}`)
      .then(response => response.text())
      .then(html => {
        const parser = new DOMParser()
        const doc = parser.parseFromString(html, "text/html")
        const items = doc.querySelectorAll(".item-cell")
        for (const item of items) {
          if (!item) continue
          const entry = {}
          const linkEl = item.querySelector('.item-title')
          entry.Title = linkEl.innerText
          const image = item.querySelector('img')
          entry.Image = image.src
          const discountPrice = item.querySelector('.price-current strong')
          if (discountPrice) {
            entry.DiscountedPrice = discountPrice.innerText
          }
          const originalPrice = item.querySelector('.price-was-data')
          if(originalPrice) {
            entry.OriginalPrice = originalPrice.innerText.replace(/[^\d.]/g, '')
          } else {
            entry.OriginalPrice = entry.DiscountedPrice
          }
          promo = item.querySelector('.item-promo')
          if (promo) {
            entry.Promo = promo 
          }
          entry.Link = linkEl.href
          entry.Category = category
          filteredData.push(entry)
        }
      })
      // .catch(err => {
      //   console.log(`Fetch Error: ${err}`)
      // })
    
    promises.push(p)
  }
  await Promise.all(promises)
  return filteredData
}

async function getNeweggCPUs(pages = 1) {
  return fetchPage("https://www.newegg.com/p/pl?d=CPU", "CPU", pages)
}

async function getNeweggMemory(pages = 1, speed, amount) {
  let modifiedUrl = "https://www.newegg.com/p/pl?d=Ram&N="
  // add a flag so that we know if we need to add a %
  let filtered = false
  console.log(`speed = ${speed}`)
  if (speed == "DDR5") {
    modifiedUrl += "601410157"
    filtered = true
  } else if (speed == "DDR4") {
    modifiedUrl += "600561665"
    filtered = true
  }
  if (amount == 16) {
    if (filtered) {
      modifiedUrl += "%"
    }
    modifiedUrl += "20500001024"
  } else if (amount == 32) {
    if (filtered) {
      modifiedUrl += "%"
    }
    modifiedUrl += "100007611%20500002048"
  }
  console.log(modifiedUrl)
  return fetchPage(modifiedUrl, "Memory", pages)
}

function getNeweggGPUs(pages) {
  return fetchPage("https://www.newegg.com/GPUs-Video-Graphics-Cards/SubCategory/ID-48?Tpk=GPU", "GPU", pages)
}

async function getNeweggMOBOs(pages) {
  return fetchPage("https://www.newegg.com/Motherboard/Category/ID-20?Tpk=Motherboard", "MB", pages)
}

async function getNeweggCases(pages) {
  return fetchPage("https://www.newegg.com/p/pl?d=Case", "Case", pages)
}

async function getNeweggPSUs(pages) {
  return fetchPage("https://www.newegg.com/p/pl?d=PSU", "PSU", pages)
}

// capacity: 32GB 100007611%20500002048 16GB 20500001024
// speed goes before N=<number id>%<next number id with a % inbetween


const searchResults = document.querySelector(".search-results")

function createItem(imageLink, title, price, link, discount, category, store = "Newegg") {
  let div = document.createElement('a')
  div.href = link
  div.target = ":blank"
  div.classList.add("search-result")
  div.classList.add(category)
  div.innerHTML = `
    <img src="${imageLink}">
    <div class="details">
      <h3>${title}</h3>
      <h3>$${price}</h3>
      <h3>-${discount}%</h3
      <a target=":blank" href="${link}">View on ${store}</a>
    </div>
  `
  searchResults.appendChild(div)
}

function filterByCategory(categoryList) {
  const parts = document.querySelectorAll('.search-result')
  if (!categoryList || categoryList.length == 0) {
    for (let part of parts) {
      part.style.display = "auto"
    }
  } else {
    for (let part of parts) {
      if (Array.from(part.classList).filter(item => categoryList.includes(item)).length > 0) {
        console.log("hi")
        part.style.display = ""
      } else {
        part.style.display = "none"
      }
    }
  }
}

let NeweggPCPartCategories = ["Case", "VGA", "Memory", "SSD", "CPU", "MB", "ACCS - PC"]
let neweggShellShockers, neweggCPUs, neweggRAM, neweggGPUs, neweggMOBOs, neweggCases, neweggPSUs

async function fetchStuff() {
  neweggCPUS = await getNeweggCPUs(3)
  for (let item of neweggCPUS) {
    if (item.Title && (item.DiscountedPrice / item.OriginalPrice) < 0.7) {
      createItem(item.Image, item.Title, item.DiscountedPrice, item.Link, Math.round(100 - (item.DiscountedPrice / item.OriginalPrice * 100)), item.Category, "Newegg")
    }
  }
  neweggShellShockers = await getShellShocker()
  for (let item of neweggShellShockers) {
    if (item.Title && NeweggPCPartCategories.includes(item.Category) && (item.DiscountedPrice / item.OriginalPrice) < 0.7) {
      createItem(item.Image, item.Title, item.DiscountedPrice, item.Link, Math.round(100 - (item.DiscountedPrice / item.OriginalPrice * 100)), item.category, "Newegg")
    }
  }
  neweggRAM = await getNeweggMemory(3)
  for (let item of neweggRAM) {
    if (item.Title && (item.DiscountedPrice / item.OriginalPrice) < 0.8) {
      createItem(item.Image, item.Title, item.DiscountedPrice, item.Link, Math.round(100 - (item.DiscountedPrice / item.OriginalPrice * 100)), item.Category, "Newegg")
    }
  }
  neweggGPUs = await getNeweggGPUs(3)
  for (let item of neweggGPUs) {
    if (item.Title && (item.DiscountedPrice / item.OriginalPrice) < 0.7) {
      createItem(item.Image, item.Title, item.DiscountedPrice, item.Link, Math.round(100 - (item.DiscountedPrice / item.OriginalPrice * 100)), item.Category, "Newegg")
    }
  }
  neweggMOBOs = await getNeweggMOBOs(3) 
  for (let item of neweggMOBOs) {
    if (item.Title && (item.DiscountedPrice / item.OriginalPrice) < 0.8) {
      createItem(item.Image, item.Title, item.DiscountedPrice, item.Link, Math.round(100 - (item.DiscountedPrice / item.OriginalPrice * 100)), item.Category, "Newegg")
    }
  }
  neweggCases = await getNeweggCases(3)
  for (let item of neweggCases) {
    if (item.Title && item.DiscountedPrice < 75) {
      createItem(item.Image, item.Title, item.DiscountedPrice, item.Link, Math.round(100 - (item.DiscountedPrice / item.OriginalPrice * 100)), item.Category, "Newegg")
    }
  }
  neweggPSUs = await getNeweggPSUs(3)
  for (let item of neweggPSUs) {
    if (item.Title && (item.DiscountedPrice / item.OriginalPrice) < 0.7) {
      createItem(item.Image, item.Title, item.DiscountedPrice, item.Link, Math.round(100 - (item.DiscountedPrice / item.OriginalPrice * 100)), item.Category, "Newegg")
    }
  }
}

fetchStuff()